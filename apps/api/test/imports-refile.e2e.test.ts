import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { Server } from 'node:http';
import type { RefileImportedMatchesResult } from '@focus-sash/contracts';
import { games, matchRevisions, matches, replays, type Database } from '@focus-sash/db';
import { parseReplay } from '@focus-sash/pasrs';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { eq } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DATABASE } from '../src/database/database.tokens';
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
	let redMatch: string;
	let blueMatch: string;

	const refile = (cookie: string) =>
		request(server).post('/api/v1/imports/showdown/refile').set('Cookie', cookie);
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
		const userId = (
			(await request(server).get('/api/v1/me').set('Cookie', ash)).body as {
				id: string;
			}
		).id;

		await db.insert(replays).values(
			SET.map((replay) => ({
				id: replay.id,
				formatId: replay.formatid,
				players: replay.players,
				uploadedAt: new Date(replay.uploadtime * 1000),
				log: replay.log,
				raw: parseReplay(replay, `https://replay.pokemonshowdown.com/${replay.id}`),
				parserVersion: 1,
			}))
		);
		const fileMatch = async (opponentName: string, replayIds: string[]) => {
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
			await db
				.insert(games)
				.values(
					replayIds.map((replayId, index) => ({ matchId, userId, gameNumber: index + 1, replayId }))
				);
			return matchId;
		};
		// Both filed under the wrong team, the way an import into one picked team did it.
		redMatch = await fileMatch('Trainer Blue', [SET[0]?.id ?? '', SET[2]?.id ?? '']);
		// Seen from Trainer Blue's side: a six none of the user's teams has.
		blueMatch = await fileMatch('Trainer Red', [SET[1]?.id ?? '']);
	});

	afterAll(async () => {
		await app?.close();
	});

	it('moves each imported match to the team whose six it shows and keeps a revision', async () => {
		const response = await refile(ash);

		expect(response.status).toBe(200);
		expect(response.body as RefileImportedMatchesResult).toEqual({
			moved: 1,
			unchanged: 0,
			unmatched: 1,
		});
		expect(await teamOf(redMatch)).toMatchObject({ teamId: sun, version: 2 });
		expect(await teamOf(blueMatch)).toMatchObject({ teamId: almost, version: 1 });
		const revisions = await db
			.select()
			.from(matchRevisions)
			.where(eq(matchRevisions.matchId, redMatch));
		expect(revisions).toEqual([
			expect.objectContaining({ revision: 2, source: 'USER', authorId: expect.any(String) }),
		]);
		expect(revisions[0]?.snapshot.match.teamId).toBe(sun);
	});

	it("does nothing the second time, nor to anyone else's matches", async () => {
		expect((await refile(ash)).body).toEqual({ moved: 0, unchanged: 1, unmatched: 1 });

		const gary = await signUp(server, 'gary@example.com');
		expect((await refile(gary)).body).toEqual({ moved: 0, unchanged: 0, unmatched: 0 });
		expect(await teamOf(redMatch)).toMatchObject({ teamId: sun, version: 2 });
	});
});
