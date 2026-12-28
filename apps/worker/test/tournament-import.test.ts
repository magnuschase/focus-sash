import { readFileSync } from 'node:fs';
import path from 'node:path';
import { and, asc, eq } from 'drizzle-orm';
import {
	createDatabase,
	games,
	importJobs,
	matchRevisions,
	matches,
	opponentTeamMembers,
	runMigrations,
	species,
	teamMembers,
	teams,
	tournamentEntries,
	tournaments,
	user,
	type Database,
	type IDatabaseConnection,
} from '@focus-sash/db';
import {
	LimitlessDetailsSchema,
	LimitlessPairingsSchema,
	LimitlessStandingsSchema,
	limitlessSpeciesId,
	PokedataRosterSchema,
	PokedataStandingsSchema,
	toPokedataTournament,
	type LimitlessPairing,
} from '@focus-sash/integrations';
import type { PinoLogger } from 'nestjs-pino';
import { afterAll, beforeAll, describe, expect, inject, it, vi } from 'vitest';
import { ImportsRepository } from '../src/imports/imports.repository';
import { LimitlessImportService } from '../src/imports/limitless-import.service';
import type { IEventPublisher } from '../src/messaging/EventPublisher.interface';
import type { ILimitlessSource } from '../src/tournaments/LimitlessSource.interface';
import type { IPokedataSource } from '../src/tournaments/PokedataSource.interface';
import { FOLLOW_FOR_MS, TournamentSyncJob } from '../src/tournaments/tournament-sync.job';
import { TournamentSyncService } from '../src/tournaments/tournament-sync.service';
import { TournamentsRepository } from '../src/tournaments/tournaments.repository';

const RED = 'tournament-red';
const EXTERNAL_ID = '6adef5e191617679e84a118f';
const NOW = new Date('2026-11-02T08:00:00Z');

/** An anonymised recording of a finished Swiss + top 8 tournament, without its final. */
const fixture = (name: string): unknown =>
	JSON.parse(readFileSync(path.join(__dirname, 'fixtures', `limitless-${name}.json`), 'utf8'));
const details = LimitlessDetailsSchema.parse(fixture('details'));
const standings = LimitlessStandingsSchema.parse(fixture('standings'));
const recorded = LimitlessPairingsSchema.parse(fixture('pairings'));
const FINAL: LimitlessPairing = {
	round: 7,
	phase: 2,
	table: null,
	match: 'T2-1',
	player1: 'player3',
	player2: 'player10',
	winner: 'player3',
	games: {},
};

/** Species the dex knows, to name on the Pokedata team sheets. */
const [firstSpecies = '', secondSpecies = ''] = (
	standings.find((standing) => standing.player === 'player1')?.decklist ?? []
).map((member) => limitlessSpeciesId(member.id));
const sheetMember = (name: string) => [
	'1',
	'000',
	'Jolly',
	null,
	'Pressure',
	name,
	'Life Orb',
	['Protect'],
];
const officialTournament = toPokedataTournament(
	PokedataStandingsSchema.parse({
		tournament: { title: '2027 Test Regional', date: 'October 24-25, 2026', day1: 2 },
		standings: {
			players: [
				{
					n: 'Red Oak',
					c: 'PL',
					s: [1, 1, 0],
					i: 4,
					r: [
						[8, 3, 1],
						[-1, 3, null],
						[8, 0, 1],
					],
				},
				{
					n: 'Blue Oak',
					c: 'DE',
					s: [1, 1, 0],
					i: 8,
					r: [
						[4, 0, 1],
						[-1, 3, null],
						[4, 3, 1],
					],
				},
			],
		},
	}),
	PokedataRosterSchema.parse([
		{ n: 'Red Oak', c: 'PL', d: 'M', tl: [sheetMember(firstSpecies)] },
		{ n: 'Blue Oak', c: 'DE', d: 'M', tl: [sheetMember(secondSpecies)] },
	])
);

const events = { publish: vi.fn<IEventPublisher['publish']>(() => Promise.resolve()) };
const logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() } as unknown as PinoLogger;
const clock = { now: () => NOW };

describe('tournament import (integration)', () => {
	let connection: IDatabaseConnection;
	let db: Database;
	let importsRepository: ImportsRepository;
	let sync: TournamentSyncService;
	let service: LimitlessImportService;
	let pairings = recorded;
	let tournamentId: string;
	let teamId: string;

	const fetchDetails = vi.fn((_id: string) => Promise.resolve(details));
	const limitless: ILimitlessSource = {
		details: (id) => fetchDetails(id),
		standings: () => Promise.resolve(standings),
		pairings: () => Promise.resolve(pairings),
	};

	const pokedata: IPokedataSource = { tournament: () => Promise.resolve(officialTournament) };

	const runImport = async () => {
		const [queued] = await db
			.insert(importJobs)
			.values({
				userId: RED,
				teamId,
				kind: 'LIMITLESS_TOURNAMENT',
				payload: { tournamentId },
			})
			.returning({ id: importJobs.id });
		const job = await importsRepository.claimNextJob(RED, NOW);
		if (!job || job.id !== queued?.id) {
			throw new Error('The tournament import was not claimed');
		}
		await service.run(job);
		const [done] = await db.select().from(importJobs).where(eq(importJobs.id, job.id));
		return done;
	};
	const roundsOf = () =>
		db
			.select()
			.from(matches)
			.where(and(eq(matches.userId, RED), eq(matches.tournamentId, tournamentId)))
			.orderBy(asc(matches.playedAt));
	const entryOf = async () => {
		const [entry] = await db
			.select()
			.from(tournamentEntries)
			.where(eq(tournamentEntries.userId, RED));
		return entry;
	};

	beforeAll(async () => {
		connection = createDatabase(inject('databaseUrl'));
		db = connection.db;
		await runMigrations(db);
		importsRepository = new ImportsRepository(db);
		const tournamentsRepository = new TournamentsRepository(db);
		sync = new TournamentSyncService(tournamentsRepository, limitless, pokedata, clock);
		service = new LimitlessImportService(importsRepository, sync, events, clock, logger);

		// The dex knows every Pokémon of the team sheets, except Corviknight.
		const ids = [
			...new Set(
				standings.flatMap((standing) =>
					(standing.decklist ?? []).map((member) => limitlessSpeciesId(member.id))
				)
			),
		].filter((id) => id !== 'corviknight');
		await db
			.insert(species)
			.values(
				ids.map((id, index) => ({
					id,
					num: 2000 + index,
					name: `Species ${id}`,
					baseSpecies: `Species ${id}`,
					types: ['Normal'],
					spriteId: id,
				}))
			)
			.onConflictDoNothing();
		await db.insert(user).values({ id: RED, name: RED, email: `${RED}@example.com` });
		const [team] = await db
			.insert(teams)
			.values({ userId: RED, formatId: 'gen9championsvgc2026regmc', name: 'Sand' })
			.returning({ id: teams.id });
		teamId = team?.id ?? '';
		const six = standings.find((standing) => standing.player === 'player1')?.decklist ?? [];
		await db.insert(teamMembers).values(
			six.map((member, index) => ({
				teamId,
				slot: index + 1,
				speciesId: limitlessSpeciesId(member.id),
			}))
		);
		const [tournament] = await db
			.insert(tournaments)
			.values({
				source: 'LIMITLESS',
				externalId: EXTERNAL_ID,
				name: 'Old name',
				formatId: 'gen9championsvgc2026regmc',
				startsAt: new Date(details.date),
				url: `https://play.limitlesstcg.com/tournament/${EXTERNAL_ID}`,
			})
			.returning({ id: tournaments.id });
		tournamentId = tournament?.id ?? '';
		await db.insert(tournamentEntries).values({
			userId: RED,
			tournamentId,
			teamId,
			player: 'player1',
			playerName: 'Player 1',
			followed: true,
		});
	});

	afterAll(async () => {
		await connection?.pool.end();
	});

	it("imports the user's rounds as matches with their opponents' team sheets", async () => {
		const job = await runImport();
		expect(job).toMatchObject({ status: 'SUCCEEDED', total: 8, processed: 8, imported: 8 });

		const rounds = await roundsOf();
		expect(rounds.map((round) => [round.roundLabel, round.result, round.bestOf])).toEqual([
			['Sunday Regulation M-C Tournament · Swiss R1', 'WIN', 3],
			['Sunday Regulation M-C Tournament · Swiss R2', 'WIN', 3],
			['Sunday Regulation M-C Tournament · Swiss R3', 'WIN', 3],
			['Sunday Regulation M-C Tournament · Swiss R4', 'WIN', 3],
			['Sunday Regulation M-C Tournament · Swiss R5', 'LOSS', 3],
			['Sunday Regulation M-C Tournament · Swiss R6', 'WIN', 3],
			['Sunday Regulation M-C Tournament · Top 8', 'WIN', 3],
			['Sunday Regulation M-C Tournament · Top 4', 'LOSS', 3],
		]);
		expect(rounds.every((round) => round.source === 'LIMITLESS' && round.teamId === teamId)).toBe(
			true
		);
		const [first] = rounds;
		expect(first?.opponentName).toBe('Player 6');
		const sheet = await db
			.select()
			.from(opponentTeamMembers)
			.where(eq(opponentTeamMembers.matchId, first?.id ?? ''))
			.orderBy(asc(opponentTeamMembers.slot));
		expect(sheet.map((member) => member.speciesId)).toEqual([
			'tyranitar',
			'excadrill',
			'gardevoir',
			'indeedeef',
			'sneasler',
			'hydreigon',
		]);
		expect(sheet[0]?.item).toEqual(expect.any(String));
		expect(sheet[0]?.moves).toHaveLength(4);
		// Player 2's sheet has a Corviknight the dex does not know: the other five are kept.
		const sixth = await db
			.select({ speciesId: opponentTeamMembers.speciesId })
			.from(opponentTeamMembers)
			.where(eq(opponentTeamMembers.matchId, rounds[5]?.id ?? ''));
		expect(sixth).toHaveLength(5);

		const third = await db
			.select({ result: games.result })
			.from(games)
			.where(eq(games.matchId, rounds[2]?.id ?? ''))
			.orderBy(asc(games.gameNumber));
		expect(third.map((game) => game.result)).toEqual(['LOSS', 'WIN', 'WIN']);
		const revisions = await db
			.select({ source: matchRevisions.source })
			.from(matchRevisions)
			.where(eq(matchRevisions.matchId, first?.id ?? ''));
		expect(revisions).toEqual([{ source: 'IMPORT' }]);

		const entry = await entryOf();
		expect(entry).toMatchObject({ placing: 3, wins: 6, losses: 2, followed: true });
		const [tournament] = await db
			.select()
			.from(tournaments)
			.where(eq(tournaments.id, tournamentId));
		expect(tournament).toMatchObject({ name: details.name, players: 43, finishedAt: null });
		expect(tournament?.phases).toHaveLength(2);
	});

	it('imports only new rounds again, keeping the edits made to imported ones', async () => {
		const [first] = await roundsOf();
		await db
			.update(matches)
			.set({ notes: 'They led Tyranitar + Excadrill', version: 2 })
			.where(eq(matches.id, first?.id ?? ''));

		const job = await runImport();
		expect(job).toMatchObject({ status: 'SUCCEEDED', total: 8, imported: 0, skipped: 8 });
		const [again] = await roundsOf();
		expect([again?.notes, again?.version]).toEqual(['They led Tyranitar + Excadrill', 2]);
	});

	it('stops following once the final is played, and after three days at the latest', async () => {
		pairings = [...recorded, FINAL];
		const result = await sync.sync(RED, tournamentId);
		expect(result).toMatchObject({ finished: true, SKIPPED: 8 });
		expect((await entryOf())?.followed).toBe(false);
		const [tournament] = await db
			.select()
			.from(tournaments)
			.where(eq(tournaments.id, tournamentId));
		expect(tournament?.finishedAt).toEqual(NOW);

		// A followed tournament that never finishes is let go three days after it started.
		await db.update(tournaments).set({ finishedAt: null }).where(eq(tournaments.id, tournamentId));
		await db
			.update(tournamentEntries)
			.set({ followed: true })
			.where(eq(tournamentEntries.userId, RED));
		fetchDetails.mockClear();
		const later = { now: () => new Date(new Date(details.date).getTime() + FOLLOW_FOR_MS + 1) };
		const job = new TournamentSyncJob(new TournamentsRepository(db), sync, later, logger);
		await job.syncFollowed();
		expect((await entryOf())?.followed).toBe(false);
		expect(fetchDetails).not.toHaveBeenCalled();
	});

	it('leaves a deactivated account out of the live sync until it comes back', async () => {
		const repository = new TournamentsRepository(db);
		const setBanned = (banned: boolean) => db.update(user).set({ banned }).where(eq(user.id, RED));
		const setFollowed = (followed: boolean) =>
			db.update(tournamentEntries).set({ followed }).where(eq(tournamentEntries.userId, RED));

		await setFollowed(true);
		await setBanned(true);
		expect(await repository.findFollowedEntries()).toEqual([]);

		await setBanned(false);
		expect(await repository.findFollowedEntries()).toHaveLength(1);
		await setFollowed(false);
	});

	it('follows Limitless in rounds the user left alone, and keeps their changes otherwise', async () => {
		const [, second, third] = await roundsOf();
		// Stat Points the user noted; a team sheet does not show any.
		const [noted] = await db
			.update(opponentTeamMembers)
			.set({ evs: { hp: 32 } })
			.where(
				and(eq(opponentTeamMembers.matchId, second?.id ?? ''), eq(opponentTeamMembers.slot, 1))
			)
			.returning();
		// The user corrects the third round's opponent by hand.
		await db
			.update(matches)
			.set({ opponentName: 'Player 8 (alt)', version: (third?.version ?? 0) + 1 })
			.where(eq(matches.id, third?.id ?? ''));
		// Limitless now has player1 losing rounds 2 and 3.
		const lost =
			(round: number) =>
			(pairing: LimitlessPairing): LimitlessPairing => {
				if (pairing.round !== round || ![pairing.player1, pairing.player2].includes('player1')) {
					return pairing;
				}
				const opponent = pairing.player1 === 'player1' ? pairing.player2 : pairing.player1;
				return {
					...pairing,
					winner: opponent,
					games: { '1': { winner: opponent ?? '' }, '2': { winner: opponent ?? '' } },
				};
			};
		pairings = [...recorded, FINAL].map(lost(2)).map(lost(3));

		const result = await sync.sync(RED, tournamentId);
		expect(result.changes).toEqual({ UNCHANGED: 6, UPDATED: 1, TO_REVIEW: 1 });
		const [secondNow] = await db
			.select()
			.from(matches)
			.where(eq(matches.id, second?.id ?? ''));
		expect(secondNow).toMatchObject({
			result: 'LOSS',
			version: (second?.version ?? 0) + 1,
			sourceProposal: null,
		});
		const [synced] = await db
			.select({ source: matchRevisions.source })
			.from(matchRevisions)
			.where(
				and(
					eq(matchRevisions.matchId, second?.id ?? ''),
					eq(matchRevisions.revision, secondNow?.version ?? 0)
				)
			);
		expect(synced?.source).toBe('SYNC');
		const [keptSpread] = await db
			.select({ evs: opponentTeamMembers.evs })
			.from(opponentTeamMembers)
			.where(
				and(
					eq(opponentTeamMembers.matchId, second?.id ?? ''),
					eq(opponentTeamMembers.speciesId, noted?.speciesId ?? '')
				)
			);
		expect(keptSpread?.evs).toEqual({ hp: 32 });
		const [thirdNow] = await db
			.select()
			.from(matches)
			.where(eq(matches.id, third?.id ?? ''));
		expect(thirdNow).toMatchObject({ opponentName: 'Player 8 (alt)', result: 'WIN' });
		expect(thirdNow?.sourceProposal).toMatchObject({ result: 'LOSS', opponentName: 'Player 8' });

		// Synced again, nothing changes: the proposal waits as it is.
		expect((await sync.sync(RED, tournamentId)).changes).toEqual({
			UNCHANGED: 7,
			UPDATED: 0,
			TO_REVIEW: 1,
		});
	});

	it('imports the rounds of a Pokedata tournament, with team sheets, and stops following it once over', async () => {
		const [official] = await db
			.insert(tournaments)
			.values({
				source: 'POKEDATA',
				externalId: '1000080',
				name: 'Old name',
				// Stored by another user, with a team of theirs: Pokedata names no format.
				formatId: 'gen9championsvgc2026regmd',
				startsAt: new Date('2026-10-24T12:00:00Z'),
				url: 'https://www.pokedata.ovh/standings2/1000080/Masters',
			})
			.returning({ id: tournaments.id });
		const id = official?.id ?? '';
		await db.insert(tournamentEntries).values({
			userId: RED,
			tournamentId: id,
			teamId,
			player: 'Red Oak [PL]',
			playerName: 'Red Oak',
			followed: true,
		});

		expect(await sync.sync(RED, id)).toMatchObject({
			total: 2,
			finished: true,
			IMPORTED: 2,
			FAILED: 0,
		});

		const rounds = await db
			.select()
			.from(matches)
			.where(eq(matches.tournamentId, id))
			.orderBy(asc(matches.playedAt));
		expect(
			rounds.map(({ source, formatId, opponentName, roundLabel, bestOf, result }) => ({
				source,
				formatId,
				opponentName,
				roundLabel,
				bestOf,
				result,
			}))
		).toEqual([
			{
				source: 'POKEDATA',
				formatId: 'gen9championsvgc2026regmc',
				opponentName: 'Blue Oak [DE]',
				roundLabel: '2027 Test Regional · Swiss R1',
				bestOf: 3,
				result: 'WIN',
			},
			{
				source: 'POKEDATA',
				formatId: 'gen9championsvgc2026regmc',
				opponentName: 'Blue Oak [DE]',
				roundLabel: '2027 Test Regional · Finals',
				bestOf: 3,
				result: 'LOSS',
			},
		]);
		// Pokedata has how a round ended, not its games: the set keeps the result, its game has none.
		expect(
			await db
				.select({ result: games.result })
				.from(games)
				.where(eq(games.matchId, rounds[0]?.id ?? ''))
		).toEqual([{ result: null }]);
		expect(
			await db
				.select({
					speciesId: opponentTeamMembers.speciesId,
					item: opponentTeamMembers.item,
					nature: opponentTeamMembers.nature,
					moves: opponentTeamMembers.moves,
				})
				.from(opponentTeamMembers)
				.where(eq(opponentTeamMembers.matchId, rounds[0]?.id ?? ''))
		).toEqual([
			{ speciesId: secondSpecies, item: 'Life Orb', nature: 'Jolly', moves: ['Protect'] },
		]);
		const [tournament] = await db.select().from(tournaments).where(eq(tournaments.id, id));
		expect(tournament).toMatchObject({ name: '2027 Test Regional', players: 2, finishedAt: NOW });
		const [entry] = await db
			.select()
			.from(tournamentEntries)
			.where(eq(tournamentEntries.tournamentId, id));
		expect(entry).toMatchObject({ placing: 1, wins: 1, losses: 1, followed: false });

		// Synced again it is what it was: one tournament, the same rounds.
		expect(await sync.sync(RED, id)).toMatchObject({
			IMPORTED: 0,
			SKIPPED: 2,
			changes: { UNCHANGED: 2, UPDATED: 0, TO_REVIEW: 0 },
		});
	});
});
