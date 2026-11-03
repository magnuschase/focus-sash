import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { Server } from 'node:http';
import type { MatchPage, SortMatchesResult } from '@focus-sash/contracts';
import { games, matchRevisions, matches, replays, type Database } from '@focus-sash/db';
import { findBestOfSetId } from '@focus-sash/integrations';
import { parseReplay } from '@focus-sash/pasrs';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { eq } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DATABASE } from '../src/database/database.tokens';
import { errorOf } from './apiError';
import { signUp } from './auth';
import { createTestApp } from './createTestApp';
import { seedSpecies } from './seedSpecies';

const FORMAT = 'gen9championsvgc2026regmc';
/** Games 1–3 of a Bo3 set: "Trainer Red" (p1) against "Trainer Blue". */
const SET = ['bo3-game1', 'bo3-game2', 'bo3-game3'].map(
	(name) =>
		JSON.parse(readFileSync(path.join(__dirname, 'fixtures', `${name}.json`), 'utf8')) as {
			id: string;
			formatid: string;
			players: string[];
			uploadtime: number;
			log: string;
			format: string;
		}
);
const paste = (six: string[]) => six.map((name) => `${name}\n- Protect\n`).join('\n');
const RED_SIX = ['Staraptor', 'Indeedee', 'Garchomp', 'Glimmora', 'Charizard', 'Whimsicott'];

describe('sorting imported matches into teams (integration)', () => {
	let app: NestExpressApplication;
	let server: Server;
	let db: Database;
	let ash: string;
	let sun: string;
	let almost: string;
	let redGame1: string;
	let redGame3: string;
	let blueMatch: string;
	let userId: string;

	const sort = (cookie: string) =>
		request(server).post('/api/v1/matches/sort').set('Cookie', cookie);
	const teamOf = async (matchId: string) => {
		const [match] = await db.select().from(matches).where(eq(matches.id, matchId));
		return match;
	};

	beforeAll(async () => {
		app = await createTestApp();
		server = app.getHttpServer();
		db = app.get<Database>(DATABASE);
		await seedSpecies(app, [
			['staraptor', 'Staraptor', 398],
			['indeedee', 'Indeedee', 876],
			['garchomp', 'Garchomp', 445],
			['glimmora', 'Glimmora', 970],
			['charizard', 'Charizard', 6],
			['whimsicott', 'Whimsicott', 547],
			['kingambit', 'Kingambit', 983],
		]);
		ash = await signUp(server, 'ash@example.com');
		const createTeam = async (six: string[]) => {
			const response = await request(server)
				.post('/api/v1/teams')
				.set('Cookie', ash)
				.send({ formatId: FORMAT, pasteText: paste(six) });
			return (response.body as { id: string }).id;
		};
		almost = await createTeam([...RED_SIX.slice(0, 5), 'Kingambit']);
		sun = await createTeam(RED_SIX);
		userId = (
			(await request(server).get('/api/v1/me').set('Cookie', ash)).body as {
				id: string;
			}
		).id;

		await db.insert(replays).values(
			SET.map((replay, index) => ({
				id: replay.id,
				formatId: replay.formatid,
				players: replay.players,
				uploadedAt: new Date(replay.uploadtime * 1000),
				log: replay.log,
				raw: parseReplay(replay, `https://replay.pokemonshowdown.com/${replay.id}`),
				// Game 2 stands for a replay of someone else's set below, so it gets no set id.
				bestOfSetId: index === 1 ? null : findBestOfSetId(replay.log),
				parserVersion: 1,
			}))
		);
		const fileMatch = async (opponentName: string, replayIds: string[], gameNumbers: number[]) => {
			const [match] = await db
				.insert(matches)
				.values({
					userId,
					teamId: almost,
					formatId: FORMAT,
					source: 'SHOWDOWN',
					opponentName,
					bestOf: 3,
					playedAt: new Date(),
				})
				.returning({ id: matches.id });
			const matchId = match?.id ?? '';
			await db.insert(games).values(
				replayIds.map((replayId, index) => ({
					matchId,
					userId,
					gameNumber: gameNumbers[index] ?? index + 1,
					replayId,
					result: 'LOSS' as const,
				}))
			);
			return matchId;
		};
		// One set split over two matches (as private sets were), both under the wrong team.
		redGame1 = await fileMatch('Trainer Blue', [SET[0]?.id ?? ''], [1]);
		redGame3 = await fileMatch('Trainer Blue', [SET[2]?.id ?? ''], [3]);
		// Seen from Trainer Blue's side: a six none of the user's teams has.
		blueMatch = await fileMatch('Trainer Red', [SET[1]?.id ?? ''], [1]);
	});

	afterAll(async () => {
		await app?.close();
	});

	it('tells which matches fit the team they are under, another team or none', async () => {
		const list = (fit: string) =>
			request(server)
				.get(`/api/v1/matches?teamId=${almost}&fit=${fit}`)
				.set('Cookie', ash)
				.then((response) => response.body as MatchPage);

		const elsewhere = await list('OTHER_TEAM');
		expect(elsewhere.items.map((match) => match.id).sort()).toEqual([redGame1, redGame3].sort());
		expect(elsewhere.items.every((match) => match.fitTeamId === sun)).toBe(true);
		expect(elsewhere.items[0]?.playerSix.map((mon) => mon.name)).toEqual([
			'Staraptor',
			'Indeedee',
			'Garchomp',
			'Glimmora',
			'Charizard',
			'Whimsicott',
		]);

		const nowhere = await list('NONE');
		expect(nowhere.items.map((match) => [match.id, match.fit, match.fitTeamId])).toEqual([
			[blueMatch, 'NONE', null],
		]);
		expect((await list('TEAM')).total).toBe(0);

		// Not one of them is the team's own: its games and statistics leave them out.
		const get = (url: string) =>
			request(server)
				.get(url)
				.set('Cookie', ash)
				.then((response) => response.body as { total: number });
		expect((await get(`/api/v1/matches?teamId=${almost}`)).total).toBe(0);
		expect((await get(`/api/v1/games?teamId=${almost}`)).total).toBe(0);
		const overview = (await get(`/api/v1/analytics/overview?teamId=${almost}`)) as unknown as {
			games: { games: number };
		};
		expect(overview.games.games).toBe(0);

		// Without a team: every match of the user's outside the team it is filed under.
		const outside = await request(server)
			.get('/api/v1/matches?fit=OTHER_TEAM&fit=NONE')
			.set('Cookie', ash);
		expect(outside.status).toBe(200);
		expect((outside.body as MatchPage).items.map((match) => match.id).sort()).toEqual(
			[redGame1, redGame3, blueMatch].sort()
		);
		expect((outside.body as MatchPage).items[0]).toMatchObject({
			teamId: almost,
			formatId: FORMAT,
		});
	});

	it('merges a split Bo3 set, moves matches to their team and keeps revisions', async () => {
		const response = await sort(ash);

		expect(response.status).toBe(200);
		expect(response.body as SortMatchesResult).toEqual({
			merged: 1,
			moved: 1,
			unchanged: 0,
			unmatched: 1,
			unmatchedByTeam: [{ teamId: almost, matches: 1 }],
		});
		expect(await teamOf(redGame1)).toMatchObject({ teamId: sun, version: 3, result: 'LOSS' });
		expect(await teamOf(redGame3)).toBeUndefined();
		const setGames = await db.select().from(games).where(eq(games.matchId, redGame1));
		expect(setGames.map((game) => game.gameNumber).sort()).toEqual([1, 3]);
		expect(await teamOf(blueMatch)).toMatchObject({ teamId: almost, version: 1 });
		const revisions = await db
			.select()
			.from(matchRevisions)
			.where(eq(matchRevisions.matchId, redGame1));
		expect(revisions.map((revision) => [revision.revision, revision.source])).toEqual(
			expect.arrayContaining([
				[2, 'USER'],
				[3, 'USER'],
			])
		);
	});

	it("does nothing the second time, nor to anyone else's matches", async () => {
		expect((await sort(ash)).body).toMatchObject({
			merged: 0,
			moved: 0,
			unchanged: 1,
			unmatched: 1,
		});

		const gary = await signUp(server, 'gary@example.com');
		expect((await sort(gary)).body).toEqual({
			merged: 0,
			moved: 0,
			unchanged: 0,
			unmatched: 0,
			unmatchedByTeam: [],
		});
		expect(await teamOf(redGame1)).toMatchObject({ teamId: sun, version: 3 });
	});

	it('keeps a match outside its team in it: it counts there and sorting leaves it', async () => {
		const keep = () =>
			request(server)
				.post('/api/v1/matches/keep')
				.set('Cookie', ash)
				.send({ matchIds: [blueMatch] });

		const kept = await keep();
		expect(kept.status).toBe(200);
		expect(kept.body).toEqual({ kept: 1 });
		const own = await request(server).get(`/api/v1/matches?teamId=${almost}`).set('Cookie', ash);
		expect((own.body as MatchPage).items.map((match) => [match.id, match.fit])).toEqual([
			[blueMatch, 'TEAM'],
		]);
		expect(await teamOf(blueMatch)).toMatchObject({
			teamId: almost,
			version: 2,
			filedByUser: true,
		});
		expect((await sort(ash)).body).toMatchObject({ moved: 0, unchanged: 2, unmatched: 0 });
		expect((await keep()).body).toEqual({ kept: 0 });
	});

	it('moves matches to another team of the same format, and deletes them', async () => {
		const move = (body: object, cookie = ash) =>
			request(server).post('/api/v1/matches/move').set('Cookie', cookie).send(body);

		const moved = await move({ matchIds: [blueMatch, redGame1], teamId: sun });
		expect(moved.status).toBe(200);
		// The merged set is under Sun already: moving it there keeps it there.
		expect(moved.body).toEqual({ moved: 2 });
		expect(await teamOf(redGame1)).toMatchObject({ teamId: sun, filedByUser: true });
		expect(await teamOf(blueMatch)).toMatchObject({ teamId: sun, version: 3, filedByUser: true });

		const otherFormat = await request(server)
			.post('/api/v1/teams')
			.set('Cookie', ash)
			.send({ formatId: 'gen9championsvgc2026regmb', pasteText: paste(RED_SIX) });
		const mismatch = await move({
			matchIds: [blueMatch],
			teamId: (otherFormat.body as { id: string }).id,
		});
		expect(mismatch.status).toBe(409);
		expect(errorOf(mismatch).code).toBe('FORMAT_MISMATCH');

		const gary = await signUp(server, 'gary2@example.com');
		const foreignTeam = await move({ matchIds: [blueMatch], teamId: sun }, gary);
		expect(foreignTeam.status).toBe(404);

		// Someone else's ids are ignored.
		const deleteForeign = await request(server)
			.post('/api/v1/matches/delete')
			.set('Cookie', gary)
			.send({ matchIds: [blueMatch] });
		expect(deleteForeign.body).toEqual({ deleted: 0 });
		const deleted = await request(server)
			.post('/api/v1/matches/delete')
			.set('Cookie', ash)
			.send({ matchIds: [blueMatch] });
		expect(deleted.body).toEqual({ deleted: 1 });
		expect(await teamOf(blueMatch)).toBeUndefined();

		const gone = await request(server).delete(`/api/v1/matches/${blueMatch}`).set('Cookie', ash);
		expect(gone.status).toBe(404);
		expect(errorOf(gone).code).toBe('MATCH_NOT_FOUND');
		expect(
			(await request(server).delete(`/api/v1/matches/${redGame1}`).set('Cookie', ash)).status
		).toBe(204);
	});

	it('deletes single games: the rest are numbered again and the last one takes the match', async () => {
		const [match] = await db
			.insert(matches)
			.values({
				userId,
				teamId: sun,
				formatId: FORMAT,
				source: 'SHOWDOWN',
				opponentName: 'Trainer Blue',
				bestOf: 3,
				result: 'LOSS',
				playedAt: new Date(),
			})
			.returning({ id: matches.id });
		const matchId = match?.id ?? '';
		const [first, second, third] = (
			await db
				.insert(games)
				.values(
					SET.map((replay, index) => ({
						matchId,
						userId,
						gameNumber: index + 1,
						replayId: replay.id,
						result: index === 1 ? ('WIN' as const) : ('LOSS' as const),
					}))
				)
				.returning({ id: games.id, gameNumber: games.gameNumber })
		)
			.sort((a, b) => a.gameNumber - b.gameNumber)
			.map((game) => game.id);
		const deleteGame = (gameId = '', cookie = ash) =>
			request(server).delete(`/api/v1/games/${gameId}`).set('Cookie', cookie);
		const numbers = async () =>
			(await db.select().from(games).where(eq(games.matchId, matchId)))
				.map((game) => [game.id, game.gameNumber])
				.sort(([, a], [, b]) => Number(a) - Number(b));

		expect((await deleteGame(first)).status).toBe(204);
		expect(await numbers()).toEqual([
			[second, 1],
			[third, 2],
		]);
		// One win and one loss left: the set is no longer decided.
		expect(await teamOf(matchId)).toMatchObject({ version: 2, result: null });
		const revisions = await db
			.select()
			.from(matchRevisions)
			.where(eq(matchRevisions.matchId, matchId));
		expect(revisions.map((revision) => [revision.revision, revision.source])).toEqual([
			[2, 'USER'],
		]);

		const gary = await signUp(server, 'gary3@example.com');
		const foreign = await deleteGame(second, gary);
		expect(foreign.status).toBe(404);
		expect(errorOf(foreign).code).toBe('GAME_NOT_FOUND');

		expect((await deleteGame(second)).status).toBe(204);
		expect(await numbers()).toEqual([[third, 1]]);
		expect((await deleteGame(third)).status).toBe(204);
		expect(await teamOf(matchId)).toBeUndefined();
	});
});
