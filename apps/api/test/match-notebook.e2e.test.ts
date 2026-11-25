import { readFileSync } from 'node:fs';
import type { Server } from 'node:http';
import path from 'node:path';
import type {
	CreateMatch,
	Match,
	MatchDetail,
	MatchPage,
	MatchRevision,
	TeamMatchups,
	TeamOverview,
	TeamUsage,
	UpdateMatch,
} from '@focus-sash/contracts';
import {
	games,
	matchRevisions,
	matches,
	opponentTeamMembers,
	replays,
	type Database,
} from '@focus-sash/db';
import { parseReplay } from '@focus-sash/pasrs';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { desc, eq } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DATABASE } from '../src/database/database.tokens';
import { errorOf } from './apiError';
import { signUp } from './auth';
import { createTestApp } from './createTestApp';
import { seedSpecies } from './seedSpecies';

const FORMAT = 'gen9championsvgc2026regmc';
const TEAM = ['Charizard', 'Venusaur', 'Garchomp', 'Pelipper', 'Kingambit', 'Sneasler'];
const THEIRS = ['incineroar', 'amoonguss', 'basculegion', 'gholdengo', 'rillaboom', 'whimsicott'];

const pick = (speciesId: string, megaEvolved = false) => ({
	speciesId,
	megaEvolved,
	megaTurn: megaEvolved ? 1 : null,
});

/** A Bo3 noted at a tournament: lost game 1, then won 2–1. */
const notes = (teamId: string): CreateMatch => ({
	teamId,
	opponentName: 'Trainer Blue',
	roundLabel: 'Swiss R3',
	bestOf: 3,
	playedAt: '2026-11-01T14:00:00.000Z',
	notes: 'Watch for Trick Room in the back.',
	opponentTeam: THEIRS.map((speciesId) => ({
		speciesId,
		item: speciesId === 'incineroar' ? 'Sitrus Berry' : null,
		ability: null,
		nature: null,
		evs: null,
		moves: speciesId === 'incineroar' ? ['Fake Out', 'Parting Shot'] : [],
	})),
	games: [
		{
			result: 'LOSS',
			notes: '',
			picks: [pick('charizard', true), pick('venusaur'), pick('garchomp'), pick('kingambit')],
			opponentPicks: [pick('incineroar'), pick('amoonguss'), pick('gholdengo')],
			videoUrl: null,
		},
		{
			result: 'WIN',
			notes: 'Led Pelipper into their Trick Room.',
			picks: [pick('pelipper'), pick('kingambit'), pick('garchomp'), pick('sneasler')],
			opponentPicks: [],
			videoUrl: null,
		},
		{ result: 'WIN', notes: '', picks: [], opponentPicks: [], videoUrl: null },
	],
});

describe('match notebook (integration)', () => {
	let app: NestExpressApplication;
	let server: Server;
	let red: string;
	let teamId: string;

	const create = (body: object, cookie = red) =>
		request(server).post('/api/v1/matches').set('Cookie', cookie).send(body);
	const detail = async (matchId: string) =>
		(await request(server).get(`/api/v1/matches/${matchId}`).set('Cookie', red))
			.body as MatchDetail;
	const update = (matchId: string, body: object, cookie = red) =>
		request(server).patch(`/api/v1/matches/${matchId}`).set('Cookie', cookie).send(body);
	/** The edit that keeps a match as it is: its notes as the detail shows them. */
	const unchanged = (match: MatchDetail): UpdateMatch => ({
		version: match.version,
		opponentName: match.opponentName,
		roundLabel: match.roundLabel,
		bestOf: match.bestOf as 1 | 3,
		playedAt: match.playedAt,
		notes: match.notes,
		opponentTeam: match.opponentTeam.map(({ mon, ...set }) => ({
			speciesId: mon.speciesId,
			...set,
		})),
		games: match.games.map((game) => ({
			id: game.id,
			result: game.result,
			notes: game.notes,
			videoUrl: game.videoUrl,
			picks: game.picks.map(({ speciesId, megaEvolved, megaTurn }) => ({
				speciesId,
				megaEvolved,
				megaTurn,
			})),
			opponentPicks: game.opponentPicks.map(({ speciesId, megaEvolved, megaTurn }) => ({
				speciesId,
				megaEvolved,
				megaTurn,
			})),
		})),
	});
	const revisionsOf = (matchId: string) =>
		app
			.get<Database>(DATABASE)
			.select()
			.from(matchRevisions)
			.where(eq(matchRevisions.matchId, matchId))
			.orderBy(matchRevisions.revision);

	beforeAll(async () => {
		app = await createTestApp();
		server = app.getHttpServer();
		await seedSpecies(app, [
			['charizard', 'Charizard', 6],
			['charizardmegay', 'Charizard-Mega-Y', 6],
			['venusaur', 'Venusaur', 3],
			['garchomp', 'Garchomp', 445],
			['pelipper', 'Pelipper', 279],
			['kingambit', 'Kingambit', 983],
			['sneasler', 'Sneasler', 903],
			['incineroar', 'Incineroar', 727],
			['amoonguss', 'Amoonguss', 591],
			['basculegion', 'Basculegion', 902],
			['gholdengo', 'Gholdengo', 1000],
			['rillaboom', 'Rillaboom', 812],
			['whimsicott', 'Whimsicott', 547],
		]);
		red = await signUp(server, 'red@example.com');
		const team = await request(server)
			.post('/api/v1/teams')
			.set('Cookie', red)
			.send({ formatId: FORMAT, pasteText: TEAM.map((name) => `${name}\n- Protect\n`).join('\n') });
		teamId = (team.body as { id: string }).id;
	});

	afterAll(async () => {
		await app?.close();
	});

	it('notes a Bo3 by hand: the set result follows the games and it counts for the team', async () => {
		const response = await create(notes(teamId));

		expect(response.status).toBe(201);
		const match = response.body as Match;
		expect(match).toMatchObject({
			teamId,
			formatId: FORMAT,
			source: 'CHAMPIONS_MANUAL',
			opponentName: 'Trainer Blue',
			roundLabel: 'Swiss R3',
			bestOf: 3,
			result: 'WIN',
			score: { wins: 2, losses: 1 },
			version: 1,
			fit: null,
		});
		expect(match.opponentSix.map((mon) => mon.speciesId)).toEqual(THEIRS);
		expect(match.games.map((game) => [game.gameNumber, game.result, game.picks.length])).toEqual([
			[1, 'LOSS', 4],
			[2, 'WIN', 4],
			[3, 'WIN', 0],
		]);
		expect(match.games[0]?.picks[0]).toMatchObject({ speciesId: 'charizard', megaEvolved: true });

		const list = await request(server).get(`/api/v1/matches?teamId=${teamId}`).set('Cookie', red);
		expect((list.body as MatchPage).items.map((item) => item.id)).toEqual([match.id]);
		const overview = await request(server)
			.get(`/api/v1/analytics/overview?teamId=${teamId}`)
			.set('Cookie', red);
		expect((overview.body as TeamOverview).bo3Sets).toMatchObject({ games: 1, wins: 1 });

		const revisions = await app
			.get<Database>(DATABASE)
			.select()
			.from(matchRevisions)
			.where(eq(matchRevisions.matchId, match.id));
		expect(revisions.map((revision) => [revision.revision, revision.source])).toEqual([
			[1, 'USER'],
		]);
	});

	it('counts a match noted by hand in the usage and matchups like a replay', async () => {
		const get = async <T>(view: string) =>
			(await request(server).get(`/api/v1/analytics/${view}?teamId=${teamId}`).set('Cookie', red))
				.body as T;
		// Usage counts the games with picks: the third game was noted without any.
		const usage = await get<TeamUsage>('usage');
		expect(usage.games).toBe(2);
		const charizard = usage.members.find((row) => row.mon.speciesId === 'charizard');
		expect(charizard).toMatchObject({
			brought: { games: 1 },
			mega: { games: 1 },
		});
		const matchups = await get<TeamMatchups>('matchups');
		expect(matchups.games).toBe(3);
		expect(matchups.table.find((row) => row.mon.speciesId === 'incineroar')).toMatchObject({
			vs: { games: 3, wins: 2, losses: 1 },
			brought: { games: 1, losses: 1 },
		});
	});

	it('refuses picks off the team or their six (rule 1) and games after a decided set (rule 2)', async () => {
		const offTeam = notes(teamId);
		offTeam.games[0]?.picks.splice(1, 1, pick('amoonguss'));
		const invalidPicks = await create(offTeam);
		expect(invalidPicks.status).toBe(400);
		expect(errorOf(invalidPicks)).toMatchObject({
			code: 'INVALID_PICKS',
			details: [{ field: 'games.0.picks.1', message: 'Amoonguss is not on your team' }],
		});

		const twoMegas = notes(teamId);
		twoMegas.games[1]?.picks.splice(0, 1, pick('pelipper', true), pick('kingambit', true));
		twoMegas.games[1]?.picks.splice(2, 1);
		expect(errorOf(await create(twoMegas)).code).toBe('INVALID_PICKS');

		const decided = notes(teamId);
		decided.games = [
			{ result: 'WIN', notes: '', picks: [], opponentPicks: [], videoUrl: null },
			{ result: 'WIN', notes: '', picks: [], opponentPicks: [], videoUrl: null },
			{ result: 'LOSS', notes: '', picks: [], opponentPicks: [], videoUrl: null },
		];
		const afterDecided = await create(decided);
		expect(afterDecided.status).toBe(409);
		expect(errorOf(afterDecided).code).toBe('SET_ALREADY_DECIDED');

		const unknown = notes(teamId);
		unknown.opponentTeam[5] = { ...unknown.opponentTeam[5], speciesId: 'missingno' } as never;
		expect(errorOf(await create(unknown)).code).toBe('UNKNOWN_SPECIES');

		const bo1 = { ...notes(teamId), bestOf: 1 };
		expect(errorOf(await create(bo1)).code).toBe('INVALID_GAMES');
	});

	it('keeps Stat Points through an edit, its history and a restore', async () => {
		const created = (await create(notes(teamId))).body as Match;
		const edit = unchanged(await detail(created.id));
		edit.opponentTeam[0] = { ...edit.opponentTeam[0], evs: { hp: 32, spe: 2 } } as never;

		expect((await update(created.id, edit)).status).toBe(200);

		const after = await detail(created.id);
		expect(after.opponentTeam[0]?.evs).toEqual({ hp: 32, spe: 2 });
		const history = await request(server)
			.get(`/api/v1/matches/${created.id}/revisions`)
			.set('Cookie', red);
		expect(JSON.stringify(history.body)).toContain('Incineroar: Stat Points');
		const restored = await request(server)
			.post(`/api/v1/matches/${created.id}/revisions/1/restore`)
			.set('Cookie', red)
			.send({ version: after.version });
		expect((restored.body as MatchDetail).opponentTeam[0]?.evs).toBeNull();
	});

	it('keeps a video of a game through an edit, its history and a restore', async () => {
		const video = 'https://www.youtube.com/watch?v=abc123&t=754s';
		const created = (await create(notes(teamId))).body as Match;
		let after = await detail(created.id);
		const withVideo = (videoUrl: string) => {
			const edit = unchanged(after);
			edit.games = edit.games.map((game, index) => (index === 1 ? { ...game, videoUrl } : game));
			return edit;
		};

		expect((await update(created.id, withVideo(` ${video} `))).status).toBe(200);
		after = await detail(created.id);
		expect(after.games.map((game) => game.videoUrl)).toEqual([null, video, null]);
		const list = await request(server).get(`/api/v1/matches?teamId=${teamId}`).set('Cookie', red);
		const listed = (list.body as MatchPage).items.find((item) => item.id === created.id);
		expect(listed?.games.map((game) => game.videoUrl)).toEqual([null, video, null]);
		const notLink = await update(created.id, withVideo('ftp://videos.example.com/1'));
		expect(notLink.status).toBe(400);
		expect(errorOf(notLink).code).toBe('VALIDATION_ERROR');

		const history = await request(server)
			.get(`/api/v1/matches/${created.id}/revisions`)
			.set('Cookie', red);
		expect(JSON.stringify(history.body)).toContain('Game 2: video added');
		const restored = await request(server)
			.post(`/api/v1/matches/${created.id}/revisions/1/restore`)
			.set('Cookie', red)
			.send({ version: after.version });
		expect((restored.body as MatchDetail).games.map((game) => game.videoUrl)).toEqual([
			null,
			null,
			null,
		]);
	});

	it('reads a match with all its notes and edits it from the version it was read at', async () => {
		const created = (await create(notes(teamId))).body as Match;
		const match = await detail(created.id);
		expect(match.opponentTeam[0]).toEqual({
			mon: { speciesId: 'incineroar', name: 'Incineroar', spriteId: 'incineroar' },
			item: 'Sitrus Berry',
			ability: null,
			nature: null,
			evs: null,
			moves: ['Fake Out', 'Parting Shot'],
		});
		expect(match.games[1]?.notes).toBe('Led Pelipper into their Trick Room.');
		expect(match.games[0]?.picks[0]).toMatchObject({ megaEvolved: true, megaTurn: 1 });

		// Game 3 was noted by mistake: without it the set is 1–1 and undecided.
		const edit = unchanged(match);
		edit.games = edit.games.slice(0, 2);
		edit.notes = 'Their Amoonguss had Rocky Helmet.';
		edit.opponentTeam[1] = { ...edit.opponentTeam[1], item: 'Rocky Helmet' } as never;
		const edited = await update(match.id, edit);
		expect(edited.status).toBe(200);
		expect(edited.body as MatchDetail).toMatchObject({
			version: 2,
			result: null,
			notes: 'Their Amoonguss had Rocky Helmet.',
			score: { wins: 1, losses: 1 },
		});
		const after = edited.body as MatchDetail;
		expect(after.games.map((game) => game.id)).toEqual(match.games.slice(0, 2).map((g) => g.id));
		expect(after.opponentTeam[1]?.item).toBe('Rocky Helmet');
		const revisions = await revisionsOf(match.id);
		expect(revisions.map((revision) => revision.revision)).toEqual([1, 2]);
		expect(revisions[1]?.diff).toEqual(
			expect.arrayContaining([{ op: 'replace', path: '/match/notes', value: edit.notes }])
		);

		// Business rule 4: an edit made from version 1 lost the race to the one above.
		const stale = await update(match.id, { ...unchanged(match), notes: 'From the phone' });
		expect(stale.status).toBe(409);
		expect(errorOf(stale).code).toBe('STALE_VERSION');

		const reordered = unchanged(after);
		reordered.games.reverse();
		const outOfOrder = await update(match.id, reordered);
		expect(outOfOrder.status).toBe(400);
		expect(errorOf(outOfOrder).code).toBe('INVALID_GAMES');

		// A new game 3 decides the set.
		const added = unchanged(after);
		added.games.push({ result: 'WIN', notes: '', picks: [], opponentPicks: [], videoUrl: null });
		const third = (await update(match.id, added)).body as MatchDetail;
		expect(third).toMatchObject({ version: 3, result: 'WIN' });
		expect(third.games.map((game) => game.gameNumber)).toEqual([1, 2, 3]);
	});

	it('lists what each version changed and brings an older one back as a new revision', async () => {
		const created = (await create(notes(teamId))).body as Match;
		const first = await detail(created.id);
		const edit = unchanged(first);
		edit.games = edit.games.slice(0, 2);
		edit.opponentName = 'Trainer Green';
		await update(created.id, edit);

		const history = await request(server)
			.get(`/api/v1/matches/${created.id}/revisions`)
			.set('Cookie', red);
		expect(history.status).toBe(200);
		expect(history.body as MatchRevision[]).toEqual([
			{
				revision: 2,
				source: 'USER',
				createdAt: expect.any(String) as string,
				changes: ['Opponent: Trainer Blue → Trainer Green', 'Game 3 removed'],
			},
			{ revision: 1, source: 'USER', createdAt: expect.any(String) as string, changes: [] },
		]);

		const restore = (revision: number, version: number, cookie = red) =>
			request(server)
				.post(`/api/v1/matches/${created.id}/revisions/${revision}/restore`)
				.set('Cookie', cookie)
				.send({ version });
		const restored = await restore(1, 2);
		expect(restored.status).toBe(200);
		expect(restored.body as MatchDetail).toMatchObject({
			version: 3,
			opponentName: 'Trainer Blue',
			result: 'WIN',
			score: { wins: 2, losses: 1 },
		});
		const back = restored.body as MatchDetail;
		expect(back.games.map((game) => game.gameNumber)).toEqual([1, 2, 3]);
		expect(back.games[0]?.picks[0]).toMatchObject({ speciesId: 'charizard', megaEvolved: true });
		expect(back.opponentTeam[0]).toMatchObject({
			item: 'Sitrus Berry',
			moves: ['Fake Out', 'Parting Shot'],
		});
		expect((await revisionsOf(created.id)).map((revision) => revision.revision)).toEqual([1, 2, 3]);

		const stale = await restore(2, 2);
		expect(stale.status).toBe(409);
		expect(errorOf(stale).code).toBe('STALE_VERSION');
		expect(errorOf(await restore(3, 3)).code).toBe('ALREADY_CURRENT');
		expect(errorOf(await restore(9, 3)).code).toBe('REVISION_NOT_FOUND');
		const gary = await signUp(server, 'gary-history@example.com');
		expect((await restore(1, 3, gary)).status).toBe(404);
	});

	it('edits an imported match without losing its replay', async () => {
		const replay = JSON.parse(
			readFileSync(path.join(__dirname, 'fixtures', 'bo3-game1.json'), 'utf8')
		) as {
			id: string;
			formatid: string;
			format: string;
			players: string[];
			uploadtime: number;
			log: string;
		};
		const db = app.get<Database>(DATABASE);
		const userId = (
			(await request(server).get('/api/v1/me').set('Cookie', red)).body as { id: string }
		).id;
		await db.insert(replays).values({
			id: replay.id,
			formatId: replay.formatid,
			players: replay.players,
			uploadedAt: new Date(replay.uploadtime * 1000),
			log: replay.log,
			raw: parseReplay(replay, `https://replay.pokemonshowdown.com/${replay.id}`),
			parserVersion: 1,
		});
		const [imported] = await db
			.insert(matches)
			.values({
				userId,
				teamId,
				formatId: FORMAT,
				source: 'SHOWDOWN',
				opponentName: 'Trainer Blue',
				bestOf: 3,
				playedAt: new Date(replay.uploadtime * 1000),
				filedByUser: true,
			})
			.returning({ id: matches.id });
		const matchId = imported?.id ?? '';
		await db
			.insert(games)
			.values({ matchId, userId, gameNumber: 1, result: 'LOSS', replayId: replay.id });
		// What team preview showed of Trainer Blue's six; the item of Kingambit was noted by hand.
		await db.insert(opponentTeamMembers).values([
			{ matchId, slot: 1, speciesId: 'sneasler' },
			{ matchId, slot: 2, speciesId: 'kingambit', item: 'Black Glasses' },
		]);

		// The replay's open team sheet fills in what the notes do not say.
		const match = await detail(matchId);
		expect(match.opponentSheetFromReplay).toBe(true);
		expect(match.opponentTeam.map(({ mon, ...set }) => [mon.speciesId, set])).toEqual([
			[
				'sneasler',
				{
					item: 'White Herb',
					ability: 'Unburden',
					nature: 'Adamant',
					evs: null,
					moves: ['Close Combat', 'Gunk Shot', 'Rock Slide', 'Protect'],
				},
			],
			[
				'kingambit',
				{
					item: 'Black Glasses',
					ability: 'Defiant',
					nature: 'Adamant',
					evs: null,
					moves: ['Sucker Punch', 'Kowtow Cleave', 'Iron Head', 'Low Kick'],
				},
			],
		]);

		const edit = unchanged(match);
		edit.notes = 'Should have led Garchomp.';
		const edited = (await update(matchId, edit)).body as MatchDetail;

		expect(edited).toMatchObject({ source: 'SHOWDOWN', version: 2, notes: edit.notes });
		expect(edited.games[0]?.replayUrl).toBe(`https://replay.pokemonshowdown.com/${replay.id}`);
		expect((await revisionsOf(matchId)).map((revision) => revision.source)).toEqual(['USER']);
		// Saved with the notes, so the sheet has nothing more to add.
		expect(edited.opponentSheetFromReplay).toBe(false);
		expect(edited.opponentTeam[0]?.ability).toBe('Unburden');
	});

	it("shows what Limitless says now of a changed round, and takes it or keeps the user's", async () => {
		const match = (await create({ ...notes(teamId), opponentName: 'Proposal Blue' })).body as Match;
		const db = app.get<Database>(DATABASE);
		const baseline = {
			opponentName: 'Proposal Blue',
			roundLabel: 'Swiss R3',
			bestOf: 3,
			result: 'WIN',
			games: ['LOSS', 'WIN', 'WIN'],
			opponentTeam: notes(teamId).opponentTeam,
		};
		const proposal = { ...baseline, result: 'LOSS', games: ['LOSS', 'WIN', 'LOSS'] };
		const propose = () =>
			db
				.update(matches)
				.set({ sourceState: baseline, sourceProposal: proposal })
				.where(eq(matches.id, match.id));
		const resolve = (take: boolean) =>
			request(server)
				.post(`/api/v1/matches/${match.id}/source-proposal`)
				.set('Cookie', red)
				.send({ take });

		await propose();
		expect((await detail(match.id)).sourceProposal?.changes).toEqual([
			'Result: win → loss',
			'Games: L W W → L W L',
		]);
		// Keeping theirs leaves the match as it is and the proposal is not made again.
		const kept = (await resolve(false)).body as MatchDetail;
		expect(kept).toMatchObject({ result: 'WIN', version: 1, sourceProposal: null });

		await propose();
		const taken = (await resolve(true)).body as MatchDetail;
		expect(taken).toMatchObject({ result: 'LOSS', version: 2, sourceProposal: null });
		// The user's notes and picks stay; the version is a SYNC revision by them.
		expect(taken.games.map((game) => [game.result, game.picks.length])).toEqual([
			['LOSS', 4],
			['WIN', 4],
			['LOSS', 0],
		]);
		const [revision] = await db
			.select({ source: matchRevisions.source, authorId: matchRevisions.authorId })
			.from(matchRevisions)
			.where(eq(matchRevisions.matchId, match.id))
			.orderBy(desc(matchRevisions.revision))
			.limit(1);
		expect(revision?.source).toBe('SYNC');
		expect(revision?.authorId).toEqual(expect.any(String));
		expect(errorOf(await resolve(true)).code).toBe('NO_SOURCE_PROPOSAL');
	});

	it("keeps an official round's result until its games decide the set", async () => {
		const unnoted = { result: null, notes: '', picks: [], opponentPicks: [], videoUrl: null };
		const match = (
			await create({ ...notes(teamId), opponentName: 'Official Blue', games: [unnoted] })
		).body as Match;
		// As a round from Pokedata comes: a won set whose one game has no result yet.
		await app
			.get<Database>(DATABASE)
			.update(matches)
			.set({
				result: 'WIN',
				sourceState: {
					opponentName: 'Official Blue',
					roundLabel: 'Swiss R3',
					bestOf: 3,
					result: 'WIN',
					games: [null],
					opponentTeam: [],
				},
			})
			.where(eq(matches.id, match.id));

		const noted = unchanged(await detail(match.id));
		noted.notes = 'Their Trick Room came late.';
		expect(((await update(match.id, noted)).body as MatchDetail).result).toBe('WIN');
		const played = unchanged(await detail(match.id));
		played.games = [
			{ ...unnoted, id: played.games[0]?.id, result: 'LOSS' },
			{ ...unnoted, result: 'LOSS' },
		];
		expect(((await update(match.id, played)).body as MatchDetail).result).toBe('LOSS');
	});

	it("keeps users to their own teams and checks the body's shape", async () => {
		const gary = await signUp(server, 'gary@example.com');
		const foreign = await create(notes(teamId), gary);
		expect(foreign.status).toBe(404);
		expect(errorOf(foreign).code).toBe('TEAM_NOT_FOUND');
		const own = (await create(notes(teamId))).body as Match;
		const othersMatch = await request(server).get(`/api/v1/matches/${own.id}`).set('Cookie', gary);
		expect(othersMatch.status).toBe(404);
		expect(errorOf(othersMatch).code).toBe('MATCH_NOT_FOUND');
		expect((await update(own.id, unchanged(await detail(own.id)), gary)).status).toBe(404);

		const malformed = await create({ teamId, opponentName: '', bestOf: 2, games: [] });
		expect(malformed.status).toBe(400);
		expect(errorOf(malformed).code).toBe('VALIDATION_ERROR');
	});
});
