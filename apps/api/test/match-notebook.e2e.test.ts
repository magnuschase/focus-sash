import type { Server } from 'node:http';
import type { CreateMatch, Match, MatchPage, TeamOverview } from '@focus-sash/contracts';
import { matchRevisions, type Database } from '@focus-sash/db';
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
		moves: speciesId === 'incineroar' ? ['Fake Out', 'Parting Shot'] : [],
	})),
	games: [
		{
			result: 'LOSS',
			notes: '',
			picks: [pick('charizard', true), pick('venusaur'), pick('garchomp'), pick('kingambit')],
			opponentPicks: [pick('incineroar'), pick('amoonguss'), pick('gholdengo')],
		},
		{
			result: 'WIN',
			notes: 'Led Pelipper into their Trick Room.',
			picks: [pick('pelipper'), pick('kingambit'), pick('garchomp'), pick('sneasler')],
			opponentPicks: [],
		},
		{ result: 'WIN', notes: '', picks: [], opponentPicks: [] },
	],
});

describe('match notebook (integration)', () => {
	let app: NestExpressApplication;
	let server: Server;
	let red: string;
	let teamId: string;

	const create = (body: object, cookie = red) =>
		request(server).post('/api/v1/matches').set('Cookie', cookie).send(body);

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
			{ result: 'WIN', notes: '', picks: [], opponentPicks: [] },
			{ result: 'WIN', notes: '', picks: [], opponentPicks: [] },
			{ result: 'LOSS', notes: '', picks: [], opponentPicks: [] },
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

	it("keeps users to their own teams and checks the body's shape", async () => {
		const gary = await signUp(server, 'gary@example.com');
		const foreign = await create(notes(teamId), gary);
		expect(foreign.status).toBe(404);
		expect(errorOf(foreign).code).toBe('TEAM_NOT_FOUND');

		const malformed = await create({ teamId, opponentName: '', bestOf: 2, games: [] });
		expect(malformed.status).toBe(400);
		expect(errorOf(malformed).code).toBe('VALIDATION_ERROR');
	});
});
