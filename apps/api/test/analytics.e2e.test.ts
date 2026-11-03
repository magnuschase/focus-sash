import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { Server } from 'node:http';
import type { TeamMatchups, TeamMoves, TeamOverview, TeamUsage } from '@focus-sash/contracts';
import {
	gamePicks,
	games,
	matches,
	opponentTeamMembers,
	replays,
	type Database,
} from '@focus-sash/db';
import { toId } from '@focus-sash/integrations';
import { parseReplay } from '@focus-sash/pasrs';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DATABASE } from '../src/database/database.tokens';
import { errorOf } from './apiError';
import { signUp } from './auth';
import { createTestApp } from './createTestApp';
import { seedSpecies } from './seedSpecies';

const FORMAT = 'gen9championsvgc2026regmc';
/** "Trainer Red" (p1) loses a Bo3 set to "Trainer Blue" 1-2. */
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
const RED_PASTE = [
	['Staraptor', 'Brave Bird'],
	['Indeedee', 'Expanding Force'],
	['Garchomp', 'Stomping Tantrum'],
	['Glimmora', 'Power Gem'],
	['Charizard', 'Heat Wave'],
	['Whimsicott', 'Tailwind'],
]
	.map(([name, move]) => `${name}\n- ${move}\n- Protect\n`)
	.join('\n');

describe('team analytics over every source (integration)', () => {
	let app: NestExpressApplication;
	let server: Server;
	let red: string;
	let teamId: string;

	const get = <T>(endpoint: string, query = '') =>
		request(server)
			.get(`/api/v1/analytics/${endpoint}?teamId=${teamId}${query}`)
			.set('Cookie', red)
			.then((response) => response.body as T);

	beforeAll(async () => {
		app = await createTestApp();
		server = app.getHttpServer();
		const db = app.get<Database>(DATABASE);
		await seedSpecies(
			app,
			[
				'Staraptor',
				'Indeedee',
				'Garchomp',
				'Glimmora',
				'Charizard',
				'Whimsicott',
				'Salamence',
				'Sneasler',
				'Kingambit',
				'Basculegion',
			].map((name, index): [string, string, number] => [toId(name), name, index + 1])
		);
		red = await signUp(server, 'red@example.com');
		teamId = (
			(
				await request(server)
					.post('/api/v1/teams')
					.set('Cookie', red)
					.send({ formatId: FORMAT, pasteText: RED_PASTE })
			).body as { id: string }
		).id;
		const userId = (
			(await request(server).get('/api/v1/me').set('Cookie', red)).body as {
				id: string;
			}
		).id;

		const fileMatch = async (
			source: 'SHOWDOWN' | 'CHAMPIONS_MANUAL',
			opponentName: string,
			result: 'WIN' | 'LOSS',
			opponentSix: string[]
		) => {
			const [match] = await db
				.insert(matches)
				.values({
					userId,
					teamId,
					formatId: FORMAT,
					source,
					opponentName,
					bestOf: source === 'SHOWDOWN' ? 3 : 1,
					result,
					playedAt: new Date('2026-11-01T10:00:00Z'),
				})
				.returning({ id: matches.id });
			const matchId = match?.id ?? '';
			await db
				.insert(opponentTeamMembers)
				.values(
					opponentSix.map((name, index) => ({ matchId, slot: index + 1, speciesId: toId(name) }))
				);
			return matchId;
		};
		const fileGame = async (
			matchId: string,
			gameNumber: number,
			result: 'WIN' | 'LOSS',
			self: string[],
			opponent: string[],
			{ replayId, mega }: { replayId?: string; mega?: string } = {}
		) => {
			const [game] = await db
				.insert(games)
				.values({ matchId, userId, gameNumber, result, replayId: replayId ?? null })
				.returning({ id: games.id });
			const picks = (side: 'SELF' | 'OPPONENT', names: string[]) =>
				names.map((name, index) => ({
					gameId: game?.id ?? '',
					side,
					pickOrder: index + 1,
					speciesId: toId(name),
					megaEvolved: name === mega,
				}));
			await db.insert(gamePicks).values([...picks('SELF', self), ...picks('OPPONENT', opponent)]);
		};

		// The Showdown set, as the worker files it from the replays.
		const raws = SET.map((replay) =>
			parseReplay(replay, `https://replay.pokemonshowdown.com/${replay.id}`)
		);
		await db.insert(replays).values(
			SET.map((replay, index) => ({
				id: replay.id,
				formatId: replay.formatid,
				players: replay.players,
				uploadedAt: new Date(replay.uploadtime * 1000),
				log: replay.log,
				raw: raws[index] ?? parseReplay(replay, ''),
				parserVersion: 1,
			}))
		);
		const set = await fileMatch('SHOWDOWN', 'Trainer Blue', 'LOSS', raws[0]?.team2 ?? []);
		await Promise.all(
			raws.map((raw, index) =>
				fileGame(set, index + 1, raw.winner === 1 ? 'WIN' : 'LOSS', raw.p1Used, raw.p2Used, {
					replayId: SET[index]?.id,
					mega: raw.p1Mega?.replace(/(?:-[XY])?-Mega$/, ''),
				})
			)
		);
		// A Bo1 written down by hand in Champions: no replay, so no moves.
		const notes = await fileMatch('CHAMPIONS_MANUAL', 'Rival', 'WIN', [
			'Kingambit',
			'Sneasler',
			'Salamence',
			'Basculegion',
		]);
		await fileGame(
			notes,
			1,
			'WIN',
			['Garchomp', 'Charizard', 'Whimsicott', 'Staraptor'],
			['Kingambit', 'Sneasler', 'Salamence', 'Basculegion'],
			{ mega: 'Charizard' }
		);
	});

	afterAll(async () => {
		await app?.close();
	});

	it('records games and matches from replays and manual notes alike', async () => {
		const overview = await get<TeamOverview>('overview');

		expect(overview.games).toMatchObject({ games: 4, wins: 2, losses: 2, winPct: 50 });
		expect(overview.matches).toMatchObject({ games: 2, wins: 1, losses: 1 });
		expect(overview.sources).toEqual(
			expect.arrayContaining([
				{ source: 'SHOWDOWN', games: 3 },
				{ source: 'CHAMPIONS_MANUAL', games: 1 },
			])
		);

		const manualOnly = await get<TeamOverview>('overview', '&source=CHAMPIONS_MANUAL');
		expect(manualOnly.games).toMatchObject({ games: 1, wins: 1 });
	});

	it("counts the six's usage and the matchups over every game", async () => {
		const usage = await get<TeamUsage>('usage');

		expect(usage.games).toBe(4);
		expect(usage.members.map((row) => row.mon.name)).toEqual([
			'Staraptor',
			'Indeedee',
			'Garchomp',
			'Glimmora',
			'Charizard',
			'Whimsicott',
		]);
		// Each game brings four and leads with two.
		const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
		expect(sum(usage.members.map((row) => row.brought.games))).toBe(16);
		expect(sum(usage.members.map((row) => row.led.games))).toBe(8);
		expect(usage.members.find((row) => row.mon.name === 'Charizard')?.mega.games).toBe(2);
		expect(sum(usage.leadPairs.mostCommon.map((pair) => pair.games))).toBe(4);

		const matchups = await get<TeamMatchups>('matchups');
		const kingambit = matchups.table.find((row) => row.mon.speciesId === 'kingambit');
		expect(kingambit?.present).toBe(4);
		expect(kingambit?.faced).toBeGreaterThanOrEqual(1);
		expect(kingambit?.mon.spriteId).toBe('kingambit');
	});

	it('counts moves from the replays only', async () => {
		const moves = await get<TeamMoves>('moves');

		expect(moves.replayGames).toBe(3);
		const charizard = moves.members.find((row) => row.mon.name === 'Charizard');
		expect(charizard?.moves).toContainEqual(
			expect.objectContaining({ move: 'Heat Wave', count: 3, inPaste: true })
		);
	});

	it('keeps other users out and checks the query', async () => {
		const gary = await signUp(server, 'gary@example.com');
		const foreign = await request(server)
			.get(`/api/v1/analytics/usage?teamId=${teamId}`)
			.set('Cookie', gary);
		expect(foreign.status).toBe(404);
		expect(errorOf(foreign).code).toBe('TEAM_NOT_FOUND');

		const badSource = await request(server)
			.get(`/api/v1/analytics/usage?teamId=${teamId}&source=VHS`)
			.set('Cookie', red);
		expect(badSource.status).toBe(400);
	});
});
