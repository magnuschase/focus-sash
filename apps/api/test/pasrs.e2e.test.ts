import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { Server } from 'node:http';
import type { PasrsReport } from '@focus-sash/contracts';
import { games, matches, replays, type Database } from '@focus-sash/db';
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
/** "Trainer Red" (p1) loses an anonymised Reg M-C Bo3 set to "Trainer Blue" 1-2. */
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
	'Staraptor @ Choice Band',
	'Ability: Reckless',
	'- Brave Bird',
	'- Close Combat',
	'- Quick Attack',
	'- U-turn',
	'',
	'Indeedee @ Psychic Seed',
	'Ability: Psychic Surge',
	'- Expanding Force',
	'- Follow Me',
	'',
	'Garchomp @ Clear Amulet',
	'Ability: Rough Skin',
	'- Stomping Tantrum',
	'- Rock Slide',
	'',
	'Glimmora @ Focus Sash',
	'Ability: Toxic Debris',
	'- Power Gem',
	'- Sludge Bomb',
	'',
	'Charizard @ Charizardite Y',
	'Ability: Solar Power',
	'- Heat Wave',
	'- Solar Beam',
	'',
	'Whimsicott @ Covert Cloak',
	'Ability: Prankster',
	'- Tailwind',
	'- Moonblast',
].join('\n');

describe('PASRS report (integration)', () => {
	let app: NestExpressApplication;
	let server: Server;
	let red: string;
	let teamId: string;

	beforeAll(async () => {
		app = await createTestApp();
		server = app.getHttpServer();
		await seedSpecies(app, [
			['staraptor', 'Staraptor', 398],
			['indeedee', 'Indeedee', 876],
			['garchomp', 'Garchomp', 445],
			['glimmora', 'Glimmora', 970],
			['charizard', 'Charizard', 6],
			['charizardmegay', 'Charizard-Mega-Y', 6],
			['whimsicott', 'Whimsicott', 547],
			['salamence', 'Salamence', 373],
			['salamencemega', 'Salamence-Mega', 373],
			['sneasler', 'Sneasler', 903],
			['kingambit', 'Kingambit', 983],
			['basculegion', 'Basculegion', 902],
		]);
		red = await signUp(server, 'red@example.com');
		const team = await request(server)
			.post('/api/v1/teams')
			.set('Cookie', red)
			.send({ formatId: FORMAT, pasteText: RED_PASTE });
		teamId = (team.body as { id: string }).id;
		const userId = (
			(await request(server).get('/api/v1/me').set('Cookie', red)).body as {
				id: string;
			}
		).id;

		// What the worker files for the set: the cached replays, one match and its three games.
		const db = app.get<Database>(DATABASE);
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
		const [match] = await db
			.insert(matches)
			.values({
				userId,
				teamId,
				formatId: FORMAT,
				source: 'SHOWDOWN',
				opponentName: 'Trainer Blue',
				bestOf: 3,
				result: 'LOSS',
				playedAt: new Date(SET[0]?.uploadtime ?? 0),
			})
			.returning({ id: matches.id });
		await db.insert(games).values(
			SET.map((replay, index) => ({
				matchId: match?.id ?? '',
				userId,
				gameNumber: index + 1,
				result: index === 1 ? ('WIN' as const) : ('LOSS' as const),
				replayId: replay.id,
			}))
		);
	});

	afterAll(async () => {
		await app?.close();
	});

	it("computes the sheet's report over the team's imported games", async () => {
		const response = await request(server)
			.get(`/api/v1/pasrs/report?teamId=${teamId}`)
			.set('Cookie', red);

		expect(response.status).toBe(200);
		const report = response.body as PasrsReport;
		expect(report).toMatchObject({ teamId, replayCount: 3 });
		expect(report.overall).toMatchObject({ played: 3, wins: 1, losses: 2 });
		expect(report.overall.winPct).toBeCloseTo(100 / 3);
		expect(report.usage.map((row) => row.mon)).toEqual(
			['Staraptor', 'Indeedee', 'Garchomp', 'Glimmora', 'Charizard', 'Whimsicott'].map((name) => ({
				name,
				spriteId: name.toLowerCase(),
			}))
		);
		// Each game brings four of the six and leads with two of them.
		const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
		expect(sum(report.usage.map((row) => row.brought.games))).toBe(12);
		expect(sum(report.usage.map((row) => row.led.games))).toBe(6);
		expect(report.leadCombos).toHaveLength(15);
		expect(sum(report.leadCombos.map((row) => row.led))).toBe(3);

		const moves = new Map(
			report.moves.map((row) => [row.mon.name, new Map(row.moves.map((m) => [m.move, m.count]))])
		);
		expect(moves.get('Charizard')?.get('Heat Wave')).toBe(3);
		expect(moves.get('Indeedee')?.get('Expanding Force')).toBe(4);
		expect(moves.get('Whimsicott')?.get('Tailwind')).toBe(3);

		expect(report.matchByMatch).toEqual([
			{
				opponent: 'Trainer Blue',
				result: 'LOSS',
				games: 'L W L',
				opponentSix: expect.arrayContaining([{ name: 'Salamence', spriteId: 'salamence' }]),
				replays: SET.map((replay) => `https://replay.pokemonshowdown.com/${replay.id}`),
			},
		]);
		expect(report.gameByGame.map((game) => [game.number, game.setGame, game.result])).toEqual([
			[1, 1, 'LOSS'],
			[2, 2, 'WIN'],
			[3, 3, 'LOSS'],
		]);
		expect(report.gameByGame[1]).toMatchObject({
			mega: { name: 'Charizard-Mega-Y', spriteId: 'charizardmegay' },
			opponentMega: { name: 'Salamence-Mega', spriteId: 'salamencemega' },
		});
		const charizard = report.usage.find((row) => row.mon.name === 'Charizard');
		expect(charizard?.mega.games).toBeGreaterThan(0);
	});

	it("keeps users out of each other's teams and checks the query", async () => {
		const gary = await signUp(server, 'gary@example.com');

		const foreign = await request(server)
			.get(`/api/v1/pasrs/report?teamId=${teamId}`)
			.set('Cookie', gary);
		expect(foreign.status).toBe(404);
		expect(errorOf(foreign).code).toBe('TEAM_NOT_FOUND');

		const missing = await request(server).get('/api/v1/pasrs/report').set('Cookie', red);
		expect(missing.status).toBe(400);
	});
});
