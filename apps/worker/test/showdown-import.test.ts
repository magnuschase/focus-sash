import { and, asc, desc, eq } from 'drizzle-orm';
import {
	archetypes,
	createDatabase,
	gamePicks,
	games,
	importJobReplays,
	importJobs,
	matchArchetypes,
	matchRevisions,
	matches,
	opponentTeamMembers,
	plannedOpponents,
	playerAliases,
	replays,
	runMigrations,
	species,
	teamMembers,
	teams,
	user,
	type Database,
	type IDatabaseConnection,
	type IFiledGame,
	type ImportJobPayload,
} from '@focus-sash/db';
import { HttpError, replayUrl, type IReplayRef } from '@focus-sash/integrations';
import { parseReplay } from '@focus-sash/pasrs';
import type { PinoLogger } from 'nestjs-pino';
import { afterAll, beforeAll, beforeEach, describe, expect, inject, it, vi } from 'vitest';
import { ImportsRepository } from '../src/imports/imports.repository';
import { PARSER_VERSION, ShowdownImportService } from '../src/imports/showdown-import.service';
import type { IShowdownSource } from '../src/imports/ShowdownSource.interface';
import type { IEventPublisher } from '../src/messaging/EventPublisher.interface';
import { loadReplayFixture } from './loadReplayFixture';

const FORMAT = 'gen9championsvgc2026regmc';
const RED = 'user-red';
const GREEN = 'user-green';
const PRIVATE_ID = 'gen9championsvgc2026regmc-2700000001';
const FIXTURES = new Map(
	(['bo3-game1', 'bo3-game2', 'bo3-game3', 'bo1'] as const).map((name) => {
		const replay = loadReplayFixture(name);
		return [replay.id, replay];
	})
);
const fixtureUrl = (name: Parameters<typeof loadReplayFixture>[0]) =>
	replayUrl({ id: loadReplayFixture(name).id, password: null });
const G1 = fixtureUrl('bo3-game1');
const G2 = fixtureUrl('bo3-game2');
const G3 = fixtureUrl('bo3-game3');
const BO1 = fixtureUrl('bo1');

const fetchReplay = vi.fn<IShowdownSource['fetchReplay']>((ref: IReplayRef) => {
	if (ref.id === PRIVATE_ID && ref.password === 'secret') {
		return Promise.resolve({ ...loadReplayFixture('bo1'), id: PRIVATE_ID });
	}
	const replay = FIXTURES.get(ref.id);
	return replay ? Promise.resolve(replay) : Promise.reject(new HttpError(replayUrl(ref), 404));
});
const searchReplays = vi.fn<IShowdownSource['searchReplays']>(({ formatId }) =>
	Promise.resolve({
		replays:
			formatId === FORMAT
				? [{ id: 'gen9championsvgc2026regmc-2708522212', format: '', players: [], uploadtime: 1 }]
				: [],
		nextBefore: null,
	})
);
const events = { publish: vi.fn<IEventPublisher['publish']>(() => Promise.resolve()) };
const logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() } as unknown as PinoLogger;

describe('Showdown import (integration)', () => {
	let connection: IDatabaseConnection;
	let db: Database;
	let repository: ImportsRepository;
	let service: ShowdownImportService;
	const teamIds = new Map<string, string>();

	/** Queues a job the way the API does (link imports list their replays as rows) and runs it. */
	const runJob = async (
		userId: string,
		input: { urls: string[]; payload?: ImportJobPayload } | ImportJobPayload,
		teamId = teamIds.get(userId) ?? null
	) => {
		const urls = 'urls' in input ? input.urls : [];
		const [job] = await db
			.insert(importJobs)
			.values({
				userId,
				teamId,
				kind: 'urls' in input ? 'SHOWDOWN_REPLAYS' : 'SHOWDOWN_USER',
				payload: 'urls' in input ? (input.payload ?? null) : input,
				total: urls.length,
			})
			.returning();
		const jobId = job?.id ?? '';
		if (urls.length) {
			await db
				.insert(importJobReplays)
				.values(urls.map((url, index) => ({ jobId, position: index + 1, url })));
		}
		const claimed = await repository.claimNextJob(userId, new Date('2026-11-03T10:00:00Z'));
		if (claimed?.id !== jobId) {
			throw new Error('The job was not claimed');
		}
		await service.run(claimed);
		const [finished] = await db.select().from(importJobs).where(eq(importJobs.id, jobId));
		return finished;
	};

	/** Error codes of the job's failed replays, in the order they were pasted. */
	const failuresOf = async (jobId = '') => {
		const rows = await db
			.select({ code: importJobReplays.errorCode })
			.from(importJobReplays)
			.where(and(eq(importJobReplays.jobId, jobId), eq(importJobReplays.status, 'FAILED')))
			.orderBy(asc(importJobReplays.position));
		return rows.map((row) => row.code);
	};

	const matchesOf = (userId: string) =>
		db.select().from(matches).where(eq(matches.userId, userId)).orderBy(asc(matches.playedAt));

	beforeAll(async () => {
		connection = createDatabase(inject('databaseUrl'));
		db = connection.db;
		await runMigrations(db);
		repository = new ImportsRepository(db);
		service = new ShowdownImportService(
			repository,
			{ fetchReplay, searchReplays },
			events,
			{ now: () => new Date('2026-11-03T10:00:00Z') },
			logger
		);

		await db
			.insert(species)
			.values(
				['Staraptor', 'Indeedee', 'Garchomp', 'Glimmora', 'Charizard', 'Whimsicott', 'Salamence']
					.concat(['Sneasler', 'Kingambit', 'Basculegion', 'Gengar', 'Incineroar'])
					.map((name, index) => ({
						id: name.toLowerCase(),
						num: index + 1,
						name,
						baseSpecies: name,
						types: ['Normal'],
						spriteId: name.toLowerCase(),
					}))
			)
			// Other test files seed some of the same species.
			.onConflictDoNothing();
		await Promise.all(
			[RED, GREEN].map(async (id) => {
				await db.insert(user).values({ id, name: id, email: `${id}@example.com` });
				const [team] = await db
					.insert(teams)
					.values({ userId: id, formatId: FORMAT, name: 'Team', isActive: true })
					.returning({ id: teams.id });
				teamIds.set(id, team?.id ?? '');
			})
		);
		await db
			.insert(playerAliases)
			.values({ userId: RED, platform: 'SHOWDOWN', handle: 'Trainer Red' });
	});

	beforeEach(() => {
		vi.clearAllMocks();
	});

	afterAll(async () => {
		await connection?.pool.end();
	});

	it('files the games of a Bo3 set under one match, in any order, and explains failures', async () => {
		const job = await runJob(RED, {
			urls: [G3, G1, replayUrl({ id: 'gen9championsvgc2026regmc-1', password: null }), BO1],
		});

		expect(job).toMatchObject({
			status: 'SUCCEEDED',
			total: 4,
			processed: 4,
			imported: 2,
			failed: 2,
			errorCode: null,
		});
		expect(await failuresOf(job?.id)).toEqual(['REPLAY_NOT_FOUND', 'NOT_YOUR_REPLAY']);
		const rows = await db
			.select({ status: importJobReplays.status, processedAt: importJobReplays.processedAt })
			.from(importJobReplays)
			.where(eq(importJobReplays.jobId, job?.id ?? ''))
			.orderBy(asc(importJobReplays.position));
		expect(rows.map((row) => row.status)).toEqual(['IMPORTED', 'IMPORTED', 'FAILED', 'FAILED']);
		expect(rows.every((row) => row.processedAt !== null)).toBe(true);
		const [match, ...others] = await matchesOf(RED);
		expect(others).toHaveLength(0);
		expect(match).toMatchObject({
			source: 'SHOWDOWN',
			formatId: FORMAT,
			opponentName: 'Trainer Blue',
			bestOf: 3,
			result: 'LOSS',
			version: 2,
		});
		const matchGames = await db
			.select()
			.from(games)
			.where(eq(games.matchId, match?.id ?? ''))
			.orderBy(asc(games.gameNumber));
		expect(matchGames.map((game) => [game.gameNumber, game.result])).toEqual([
			[1, 'LOSS'],
			[3, 'LOSS'],
		]);
		const revisions = await db
			.select()
			.from(matchRevisions)
			.where(eq(matchRevisions.matchId, match?.id ?? ''))
			.orderBy(asc(matchRevisions.revision));
		expect(revisions.map((revision) => [revision.revision, revision.source])).toEqual([
			[1, 'IMPORT'],
			[2, 'IMPORT'],
		]);
		expect(revisions[0]?.diff).toBeNull();
		expect(revisions[1]?.snapshot.games).toHaveLength(2);
		expect(events.publish).toHaveBeenCalledWith('import.progress', {
			jobId: job?.id,
			userId: RED,
		});
	});

	it('adds later games to the same match and skips replays already imported', async () => {
		const job = await runJob(RED, { urls: [G1, G2] });

		expect(job).toMatchObject({ status: 'SUCCEEDED', imported: 1, skipped: 1, failed: 0 });
		const [match] = await matchesOf(RED);
		expect(match).toMatchObject({ version: 3, result: 'LOSS' });
		const opponentSix = await db
			.select()
			.from(opponentTeamMembers)
			.where(eq(opponentTeamMembers.matchId, match?.id ?? ''))
			.orderBy(asc(opponentTeamMembers.slot));
		expect(opponentSix).toHaveLength(6);
		// The replay's open team sheet fills in their sets.
		expect(opponentSix[0]).toMatchObject({
			speciesId: 'salamence',
			item: 'Salamencite',
			ability: 'Intimidate',
			nature: 'Modest',
			moves: ['Hyper Voice', 'Draco Meteor', 'Flamethrower', 'Protect'],
		});
		expect(opponentSix.every((member) => member.item !== null)).toBe(true);

		const [game2] = await db
			.select()
			.from(games)
			.where(and(eq(games.matchId, match?.id ?? ''), eq(games.gameNumber, 2)));
		expect(game2?.result).toBe('WIN');
		const megas = await db
			.select({ side: gamePicks.side, speciesId: gamePicks.speciesId, turn: gamePicks.megaTurn })
			.from(gamePicks)
			.where(and(eq(gamePicks.gameId, game2?.id ?? ''), eq(gamePicks.megaEvolved, true)))
			.orderBy(asc(gamePicks.side));
		expect(megas).toEqual([
			{ side: 'SELF', speciesId: 'charizard', turn: 1 },
			{ side: 'OPPONENT', speciesId: 'salamence', turn: 2 },
		]);
	});

	it('fills the sets of matches imported before sheets were stored, once', async () => {
		const [match] = await matchesOf(RED);
		const matchId = match?.id ?? '';
		// As an older import left them: the six without sets; the user wrote one item themselves.
		await db
			.update(opponentTeamMembers)
			.set({ item: null, ability: null, nature: null, moves: [] })
			.where(eq(opponentTeamMembers.matchId, matchId));
		await db
			.update(opponentTeamMembers)
			.set({ item: 'Choice Specs' })
			.where(and(eq(opponentTeamMembers.matchId, matchId), eq(opponentTeamMembers.slot, 1)));

		expect(await repository.fillOpenTeamSheets()).toEqual({ matches: 1, pokemon: 6 });
		const six = await db
			.select()
			.from(opponentTeamMembers)
			.where(eq(opponentTeamMembers.matchId, matchId))
			.orderBy(asc(opponentTeamMembers.slot));
		expect(six[0]).toMatchObject({ item: 'Choice Specs', ability: 'Intimidate', nature: 'Modest' });
		expect(six[1]).toMatchObject({ speciesId: 'sneasler', item: 'White Herb' });
		const [filled] = await matchesOf(RED);
		expect(filled?.version).toBe((match?.version ?? 0) + 1);
		const [revision] = await db
			.select({ source: matchRevisions.source, revision: matchRevisions.revision })
			.from(matchRevisions)
			.where(eq(matchRevisions.matchId, matchId))
			.orderBy(desc(matchRevisions.revision))
			.limit(1);
		expect(revision).toEqual({ source: 'IMPORT', revision: filled?.version });

		// Nothing is left to fill a second time.
		expect(await repository.fillOpenTeamSheets()).toEqual({ matches: 0, pokemon: 0 });
	});

	it("files the notes an import brings: a game's, its set's and its tags", async () => {
		const BLUE = 'import-blue';
		await db.insert(user).values({ id: BLUE, name: BLUE, email: `${BLUE}@example.com` });
		const [team] = await db
			.insert(teams)
			.values({ userId: BLUE, formatId: FORMAT, name: 'Team', isActive: true })
			.returning({ id: teams.id });
		await db
			.insert(playerAliases)
			.values({ userId: BLUE, platform: 'SHOWDOWN', handle: 'Trainer Blue' });

		const job = await runJob(
			BLUE,
			{
				urls: [G1, G2, G3],
				payload: {
					notes: {
						games: { [G1]: 'Lost the lead' },
						sets: [
							{
								urls: [G1, G2, G3],
								notes: 'Watch Trick Room',
								tags: ['Trick Room', 'sun'],
								hiddenTags: ['Rain'],
								roundLabel: 'Weekly · Top 8',
								opponentTeam: [
									{
										speciesId: 'staraptor',
										item: 'Choice Band',
										ability: null,
										nature: 'Adamant',
										moves: [],
									},
								],
							},
						],
					},
				},
			},
			team?.id
		);
		expect(job).toMatchObject({ status: 'SUCCEEDED', imported: 3 });
		const [match] = await matchesOf(BLUE);
		expect([match?.notes, match?.roundLabel]).toEqual(['Watch Trick Room', 'Weekly · Top 8']);
		// Red's open team sheet named Staraptor's set already: notes only add what it leaves out.
		const [staraptor] = await db
			.select({ item: opponentTeamMembers.item, nature: opponentTeamMembers.nature })
			.from(opponentTeamMembers)
			.where(
				and(
					eq(opponentTeamMembers.matchId, match?.id ?? ''),
					eq(opponentTeamMembers.speciesId, 'staraptor')
				)
			);
		expect(staraptor).toEqual({ item: 'Staraptite', nature: 'Jolly' });
		const setGames = await db
			.select({ gameNumber: games.gameNumber, notes: games.notes })
			.from(games)
			.where(eq(games.matchId, match?.id ?? ''))
			.orderBy(asc(games.gameNumber));
		expect(setGames.map((game) => game.notes)).toEqual(['Lost the lead', '', '']);
		const tags = await db
			.select({
				name: archetypes.name,
				assignedBy: matchArchetypes.assignedBy,
				hidden: matchArchetypes.hidden,
			})
			.from(matchArchetypes)
			.innerJoin(archetypes, eq(archetypes.id, matchArchetypes.archetypeId))
			.where(eq(matchArchetypes.matchId, match?.id ?? ''))
			.orderBy(asc(archetypes.name));
		expect(tags).toEqual([
			{ name: 'Rain', assignedBy: 'USER', hidden: true },
			{ name: 'Trick Room', assignedBy: 'USER', hidden: false },
			{ name: 'sun', assignedBy: 'USER', hidden: false },
		]);
	});

	/** A user of their own who played the fixtures as Trainer Blue, with a team to file them under. */
	const addBluePlayer = async (id: string) => {
		await db.insert(user).values({ id, name: id, email: `${id}@example.com` });
		const [team] = await db
			.insert(teams)
			.values({ userId: id, formatId: FORMAT, name: 'Team', isActive: true })
			.returning({ id: teams.id });
		await db
			.insert(playerAliases)
			.values({ userId: id, platform: 'SHOWDOWN', handle: 'Trainer Blue' });
		return team?.id ?? '';
	};

	const filedGame = (gameNumber: number, game: Partial<IFiledGame>): IFiledGame => ({
		url: null,
		gameNumber,
		result: null,
		playedAt: null,
		notes: '',
		videoUrl: null,
		reviewedAt: null,
		picks: [],
		opponentPicks: [],
		...game,
	});
	const filedPick = (speciesId: string, megaTurn: number | null = null) => ({
		speciesId,
		megaEvolved: megaTurn !== null,
		megaTurn,
	});

	it('files a match of a team file as the user had changed it, not as its replays show it', async () => {
		const SILVER = 'import-silver';
		const teamId = await addBluePlayer(SILVER);
		const [planned] = await db
			.insert(plannedOpponents)
			.values({ userId: SILVER, teamId, name: 'Red', position: 0, source: 'FROM_MATCH' })
			.returning({ id: plannedOpponents.id });

		const job = await runJob(
			SILVER,
			{
				// Game 2 is read first: whichever comes first starts the match.
				urls: [G2, G1],
				payload: {
					notes: {
						games: { [G1]: 'Lost the lead' },
						sets: [
							{
								urls: [G1, G2],
								notes: '',
								tags: [],
								opponentTeam: [
									{
										speciesId: 'incineroar',
										item: 'Sitrus Berry',
										ability: null,
										nature: null,
										evs: { hp: 32 },
										moves: ['Fake Out'],
									},
									{ speciesId: 'gengar', item: null, ability: null, nature: null, moves: [] },
								],
								match: {
									opponentName: 'Trainer Red / Red Oak [US]',
									bestOf: 3,
									playedAt: '2026-11-27T18:20:00.000Z',
									filedByUser: true,
									games: [
										filedGame(1, {
											url: G1,
											result: 'WIN',
											playedAt: '2026-11-27T18:21:00.000Z',
											videoUrl: 'https://youtu.be/abc123',
											reviewedAt: '2026-11-28T09:00:00.000Z',
											picks: [filedPick('kingambit'), filedPick('salamence', 3)],
											opponentPicks: [filedPick('gengar'), filedPick('incineroar')],
										}),
										filedGame(2, { url: G2, result: 'LOSS' }),
										// Added by hand, so no replay brings it.
										filedGame(3, {
											result: 'WIN',
											notes: 'Played on cartridge',
											picks: [filedPick('sneasler'), filedPick('kingambit')],
										}),
									],
									plannedOpponentIds: [planned?.id ?? ''],
								},
							},
						],
					},
				},
			},
			teamId
		);
		expect(job).toMatchObject({ status: 'SUCCEEDED', imported: 2 });

		const stored = await matchesOf(SILVER);
		expect(stored).toHaveLength(1);
		const [match] = stored;
		expect(match).toMatchObject({
			opponentName: 'Trainer Red / Red Oak [US]',
			result: 'WIN',
			filedByUser: true,
			playedAt: new Date('2026-11-27T18:20:00.000Z'),
		});
		const six = await db
			.select()
			.from(opponentTeamMembers)
			.where(eq(opponentTeamMembers.matchId, match?.id ?? ''))
			.orderBy(asc(opponentTeamMembers.slot));
		expect(six.map(({ speciesId, item, evs, moves }) => [speciesId, item, evs, moves])).toEqual([
			['incineroar', 'Sitrus Berry', { hp: 32 }, ['Fake Out']],
			['gengar', null, null, []],
		]);
		const setGames = await db
			.select()
			.from(games)
			.where(eq(games.matchId, match?.id ?? ''))
			.orderBy(asc(games.gameNumber));
		expect(setGames.map((game) => [game.gameNumber, game.result, game.notes])).toEqual([
			[1, 'WIN', 'Lost the lead'],
			[2, 'LOSS', ''],
			[3, 'WIN', 'Played on cartridge'],
		]);
		expect(setGames[0]).toMatchObject({
			videoUrl: 'https://youtu.be/abc123',
			playedAt: new Date('2026-11-27T18:21:00.000Z'),
			reviewedAt: new Date('2026-11-28T09:00:00.000Z'),
		});
		expect(setGames.map((game) => game.replayId !== null)).toEqual([true, true, false]);
		const picksOf = async (gameId = '') =>
			(
				await db
					.select()
					.from(gamePicks)
					.where(eq(gamePicks.gameId, gameId))
					.orderBy(asc(gamePicks.side), asc(gamePicks.pickOrder))
			).map((pick) => [pick.side, pick.speciesId, pick.megaTurn]);
		expect(await picksOf(setGames[0]?.id)).toEqual([
			['SELF', 'kingambit', null],
			['SELF', 'salamence', 3],
			['OPPONENT', 'gengar', null],
			['OPPONENT', 'incineroar', null],
		]);
		// The file had no picks for game 2, so its replay's stand.
		expect((await picksOf(setGames[1]?.id)).length).toBeGreaterThan(0);
		expect(await picksOf(setGames[2]?.id)).toHaveLength(2);
		const [linked] = await db
			.select({ sourceMatchId: plannedOpponents.sourceMatchId })
			.from(plannedOpponents)
			.where(eq(plannedOpponents.id, planned?.id ?? ''));
		expect(linked?.sourceMatchId).toBe(match?.id);
	});

	it('adds the games of a team file to a match the user has, which keeps what it says', async () => {
		const CRYSTAL = 'import-crystal';
		const teamId = await addBluePlayer(CRYSTAL);
		await runJob(CRYSTAL, { urls: [G1] }, teamId);
		await db
			.update(matches)
			.set({ opponentName: 'My own name' })
			.where(eq(matches.userId, CRYSTAL));

		const job = await runJob(
			CRYSTAL,
			{
				urls: [G1, G2],
				payload: {
					notes: {
						games: {},
						sets: [
							{
								urls: [G1, G2],
								notes: '',
								tags: [],
								match: {
									opponentName: 'From the file',
									bestOf: 3,
									playedAt: '2026-11-27T18:20:00.000Z',
									filedByUser: false,
									games: [
										filedGame(2, { url: G1, result: 'LOSS' }),
										// The match has a game 1 already, so this one takes its replay's number.
										filedGame(1, { url: G2, videoUrl: 'https://youtu.be/abc123' }),
									],
									plannedOpponentIds: [],
								},
							},
						],
					},
				},
			},
			teamId
		);
		expect(job).toMatchObject({ imported: 1, skipped: 1 });
		const stored = await matchesOf(CRYSTAL);
		expect(stored.map((match) => match.opponentName)).toEqual(['My own name']);
		const setGames = await db
			.select({ gameNumber: games.gameNumber, videoUrl: games.videoUrl })
			.from(games)
			.where(eq(games.matchId, stored[0]?.id ?? ''))
			.orderBy(asc(games.gameNumber));
		expect(setGames).toEqual([
			{ gameNumber: 1, videoUrl: null },
			{ gameNumber: 2, videoUrl: 'https://youtu.be/abc123' },
		]);
	});

	it('serves a cached private replay only to someone with its password', async () => {
		const withPassword = await runJob(RED, {
			urls: [replayUrl({ id: PRIVATE_ID, password: 'secret' })],
		});
		expect(await failuresOf(withPassword?.id)).toEqual(['NOT_YOUR_REPLAY']);

		const without = await runJob(RED, { urls: [replayUrl({ id: PRIVATE_ID, password: null })] });

		expect(without).toMatchObject({ status: 'FAILED', imported: 0, failed: 1 });
		expect(await failuresOf(without?.id)).toEqual(['REPLAY_NOT_FOUND']);
		expect(fetchReplay).toHaveBeenCalledTimes(1);
	});

	it("imports a Showdown name's replays from every ladder of the format", async () => {
		const job = await runJob(GREEN, { username: 'Trainer Green', formatId: FORMAT });

		expect(searchReplays.mock.calls.map(([query]) => query.formatId)).toEqual([
			'gen9championsvgc2026regmc',
			'gen9championsvgc2026regmcbo3',
		]);
		expect(job).toMatchObject({ status: 'SUCCEEDED', total: 1, imported: 1 });
		const [match] = await matchesOf(GREEN);
		expect(match).toMatchObject({ bestOf: 1, result: 'WIN', opponentName: 'Trainer Yellow' });
	});

	it('pages through every search result and stops on a cursor that does not move on', async () => {
		const result = (id: number, uploadtime: number) => ({
			id: `gen9championsvgc2026regmc-${id}`,
			format: '',
			players: [],
			uploadtime,
		});
		searchReplays.mockImplementation(({ formatId, before }) => {
			if (formatId !== FORMAT) {
				return Promise.resolve({ replays: [], nextBefore: null });
			}
			if (before === undefined) {
				return Promise.resolve({ replays: [result(4, 400), result(3, 300)], nextBefore: 300 });
			}
			// Same cursor again: a third request would loop forever.
			return Promise.resolve({ replays: [result(2, 200), result(3, 300)], nextBefore: 300 });
		});

		const job = await runJob(GREEN, { username: 'Trainer Green', formatId: FORMAT });

		expect(searchReplays).toHaveBeenCalledTimes(3);
		expect(job).toMatchObject({ total: 3, processed: 3, failed: 3 });
		const rows = await db
			.select({ url: importJobReplays.url })
			.from(importJobReplays)
			.where(eq(importJobReplays.jobId, job?.id ?? ''))
			.orderBy(asc(importJobReplays.position));
		expect(rows.map((row) => row.url.split('-').at(-1))).toEqual(['4', '3', '2']);
	});

	it('keeps the fourth Pokémon when a mega comes back under another name, cached replays too', async () => {
		const MEGA = 'user-mega';
		await db.insert(user).values({ id: MEGA, name: MEGA, email: `${MEGA}@example.com` });
		const [team] = await db
			.insert(teams)
			.values({ userId: MEGA, formatId: FORMAT, name: 'Team', isActive: true })
			.returning({ id: teams.id });
		await db
			.insert(playerAliases)
			.values({ userId: MEGA, platform: 'SHOWDOWN', handle: 'Trainer Green' });
		const bo1 = loadReplayFixture('bo1');
		// Trainer Green's third Pokémon mega evolves and comes back before the fourth is brought in.
		const log = [
			bo1.log.replaceAll('Gengar, L50, F', 'Garchomp, L50, F'),
			'|switch|p1b: Gengar|Garchomp-Mega-Z, L50, F|50/100',
			'|switch|p1a: Sneasler|Sneasler, L50, F|100/100',
		].join('\n');
		const fresh = { ...bo1, id: 'gen9championsvgc2026regmc-2700000002', log };
		const cached = { ...bo1, id: 'gen9championsvgc2026regmc-2700000003', log };
		const urls = [fresh, cached].map(({ id }) => replayUrl({ id, password: null }));
		fetchReplay.mockResolvedValueOnce(fresh);
		await db.insert(replays).values({
			id: cached.id,
			formatId: cached.formatid,
			players: cached.players,
			uploadedAt: new Date(cached.uploadtime * 1000),
			log,
			raw: parseReplay(cached, urls[1] ?? ''),
			parserVersion: PARSER_VERSION - 1,
		});

		const job = await runJob(MEGA, { urls }, team?.id);

		expect(job).toMatchObject({ status: 'SUCCEEDED', imported: 2 });
		expect(fetchReplay).toHaveBeenCalledTimes(1);
		const picks = await db
			.select({ replayId: games.replayId, order: gamePicks.pickOrder, id: gamePicks.speciesId })
			.from(gamePicks)
			.innerJoin(games, eq(games.id, gamePicks.gameId))
			.where(and(eq(games.userId, MEGA), eq(gamePicks.side, 'SELF')))
			.orderBy(asc(games.replayId), asc(gamePicks.pickOrder));
		// The first two are not in this test's dex.
		expect(picks).toEqual(
			[fresh.id, cached.id].flatMap((replayId) => [
				{ replayId, order: 3, id: 'garchomp' },
				{ replayId, order: 4, id: 'sneasler' },
			])
		);
		const [stored] = await db.select().from(replays).where(eq(replays.id, cached.id));
		expect(stored).toMatchObject({
			parserVersion: PARSER_VERSION,
			raw: { url: urls[1], p1Used: ['Archaludon', 'Politoed', 'Garchomp', 'Sneasler'] },
		});
	});

	it('files each replay under the team whose six matches its team preview', async () => {
		const AUTO = 'user-auto';
		await db.insert(user).values({ id: AUTO, name: AUTO, email: `${AUTO}@example.com` });
		await db.insert(playerAliases).values([
			{ userId: AUTO, platform: 'SHOWDOWN', handle: 'Trainer Red' },
			{ userId: AUTO, platform: 'SHOWDOWN', handle: 'Trainer Green' },
		]);
		const createTeam = async (name: string, six: string[]) => {
			const [team] = await db
				.insert(teams)
				.values({ userId: AUTO, formatId: FORMAT, name })
				.returning({ id: teams.id });
			const teamId = team?.id ?? '';
			await db
				.insert(teamMembers)
				.values(six.map((speciesId, index) => ({ teamId, slot: index + 1, speciesId })));
			return teamId;
		};
		const redSix = ['staraptor', 'indeedee', 'garchomp', 'glimmora', 'charizard', 'whimsicott'];
		await createTeam('Almost', [...redSix.slice(0, 5), 'kingambit']);
		const sun = await createTeam('Sun', [...redSix].reverse());

		// G1 is Trainer Red's team; the Bo1 is Trainer Green's, which no team of the user's matches.
		const job = await runJob(AUTO, { urls: [G1, BO1] }, null);

		expect(job).toMatchObject({ status: 'SUCCEEDED', imported: 1, failed: 1 });
		expect(await failuresOf(job?.id)).toEqual(['NO_MATCHING_TEAM']);
		const filed = await matchesOf(AUTO);
		expect(filed.map((match) => match.teamId)).toEqual([sun]);
	});
});
