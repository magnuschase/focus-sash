import type { Server } from 'node:http';
import type {
	LimitlessStandingPage,
	LimitlessTournamentPage,
	TournamentImport,
	TournamentPage,
} from '@focus-sash/contracts';
import { tournaments, type Database } from '@focus-sash/db';
import {
	HttpError,
	LimitlessDetailsSchema,
	LimitlessStandingsSchema,
	type LimitlessTournament,
} from '@focus-sash/integrations';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { eq } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { DATABASE } from '../src/database/database.tokens';
import { JOB_PUBLISHER } from '../src/messaging/messaging.tokens';
import type { ILimitlessSource } from '../src/modules/tournaments/LimitlessSource.interface';
import { LIMITLESS_SOURCE } from '../src/modules/tournaments/tournaments.tokens';
import { errorOf } from './apiError';
import { signUp } from './auth';
import { createTestApp } from './createTestApp';
import type { FakeJobPublisher } from './fakeJobPublisher';
import { seedSpecies } from './seedSpecies';

const FORMAT = 'gen9championsvgc2026regmc';
const TEAM = ['Garchomp', 'Kingambit', 'Sneasler', 'Amoonguss', 'Basculegion', 'Gholdengo'];
const RAIN = ['Pelipper', 'Archaludon', 'Basculegion', 'Kingambit', 'Amoonguss', 'Gholdengo'];
const SUNDAY = 'aaaaaaaaaaaaaaaaaaaaaaaa';
const CUSTOM = 'bbbbbbbbbbbbbbbbbbbbbbbb';
const MISSING = 'cccccccccccccccccccccccc';
const DOWN = 'dddddddddddddddddddddddd';

const sheet = (names: string[]) =>
	names.map((name) => ({
		id: name.toLowerCase(),
		name,
		item: 'Sitrus Berry',
		ability: null,
		attacks: ['Protect'],
		nature: 'Jolly',
	}));

/** Limitless's latest M-C tournaments. */
const latest: LimitlessTournament[] = [
	SUNDAY,
	'eeeeeeeeeeeeeeeeeeeeeeee',
	'ffffffffffffffffffffffff',
].map((id, index) => ({
	id,
	game: 'VGC',
	format: 'M-C',
	name: index < 2 ? `Weekly #${index + 1}` : 'Pokémon Café Cup',
	date: `2026-11-0${index + 1}T18:00:00.000Z`,
	players: 32,
}));

/** Limitless as recorded: every 24-hex id is an M-C tournament, except the special ones. */
const limitless: ILimitlessSource = {
	tournaments: () => Promise.resolve(latest.slice(0, 2)),
	latestTournaments: () => Promise.resolve(latest),
	details: (id) => {
		if (id === MISSING) {
			return Promise.reject(new HttpError(`limitless/${id}`, 404));
		}
		if (id === DOWN) {
			return Promise.reject(new HttpError(`limitless/${id}`, 503));
		}
		return Promise.resolve(
			LimitlessDetailsSchema.parse({
				id,
				game: 'VGC',
				format: id === CUSTOM ? 'CUSTOM' : 'M-C',
				name: id === SUNDAY ? 'Sunday Cup' : `Cup ${id.slice(0, 4)}`,
				date: '2026-11-02T02:00:00.000Z',
				players: 43,
				organizer: { id: 1, name: 'Test Organizer' },
				phases: [{ phase: 1, type: 'SWISS', rounds: 6, mode: 'BO3' }],
			})
		);
	},
	standings: () =>
		Promise.resolve(
			LimitlessStandingsSchema.parse([
				{
					player: 'redvgc',
					name: 'Red',
					placing: 5,
					record: { wins: 4, losses: 2, ties: 0 },
					decklist: sheet(TEAM),
				},
				{ player: 'bluevgc', name: 'Blue', placing: 1, decklist: sheet(RAIN), drop: null },
			])
		),
};

describe('tournaments (integration)', () => {
	let app: NestExpressApplication;
	let server: Server;
	let publisher: FakeJobPublisher;
	let red: string;
	let teamId: string;

	const importTournament = (cookie: string, body: object) =>
		request(server).post('/api/v1/tournaments/import').set('Cookie', cookie).send(body);
	const follow = (cookie: string, tournamentId: string) =>
		request(server).post(`/api/v1/tournaments/${tournamentId}/follow`).set('Cookie', cookie);

	beforeAll(async () => {
		app = await createTestApp({
			override: (builder) => builder.overrideProvider(LIMITLESS_SOURCE).useValue(limitless),
		});
		server = app.getHttpServer();
		publisher = app.get<FakeJobPublisher>(JOB_PUBLISHER);
		await seedSpecies(app, [
			['garchomp', 'Garchomp', 445],
			['kingambit', 'Kingambit', 983],
			['sneasler', 'Sneasler', 903],
			['amoonguss', 'Amoonguss', 591],
			['basculegion', 'Basculegion', 902],
			['gholdengo', 'Gholdengo', 1000],
			['pelipper', 'Pelipper', 279],
			['archaludon', 'Archaludon', 1018],
		]);
		red = await signUp(server, 'red@example.com');
		await request(server)
			.post('/api/v1/me/aliases')
			.set('Cookie', red)
			.send({ platform: 'LIMITLESS', handle: 'RedVGC' });
		const team = await request(server)
			.post('/api/v1/teams')
			.set('Cookie', red)
			.send({ formatId: FORMAT, pasteText: TEAM.map((name) => `${name}\n- Protect\n`).join('\n') });
		teamId = (team.body as { id: string }).id;
	});

	beforeEach(() => {
		publisher.publish.mockClear();
	});

	afterAll(async () => {
		await app?.close();
	});

	it("imports the user's rounds into the team whose six they played, found by their Limitless name", async () => {
		const queued = await importTournament(red, {
			tournament: `https://play.limitlesstcg.com/tournament/${SUNDAY}/standings`,
		});
		expect(queued.status).toBe(202);
		const { job, tournament } = queued.body as TournamentImport;
		expect(job).toMatchObject({ kind: 'LIMITLESS_TOURNAMENT', status: 'QUEUED', teamId });
		expect(publisher.publish).toHaveBeenCalledWith('import.limitless', { jobId: job.id });
		expect(tournament).toMatchObject({
			externalId: SUNDAY,
			name: 'Sunday Cup',
			url: `https://play.limitlesstcg.com/tournament/${SUNDAY}`,
			formatId: FORMAT,
			organizer: 'Test Organizer',
			finished: false,
			matches: 0,
			entry: {
				team: { id: teamId },
				player: 'redvgc',
				playerName: 'Red',
				placing: 5,
				record: { wins: 4, losses: 2, ties: 0 },
				followed: false,
			},
		});

		// Importing it again queues its new rounds; the tournament stays one.
		const again = (await importTournament(red, { tournament: SUNDAY })).body as TournamentImport;
		expect(again.tournament.id).toBe(tournament.id);
		const page = (await request(server).get('/api/v1/tournaments').set('Cookie', red))
			.body as TournamentPage;
		expect(page.total).toBe(1);
	});

	it('says why a tournament cannot be imported', async () => {
		const code = async (body: object, cookie = red) =>
			errorOf(await importTournament(cookie, body)).code;
		expect(await code({ tournament: 'https://limitlesstcg.com/tournaments/12' })).toBe(
			'INVALID_TOURNAMENT_LINK'
		);
		expect(await code({ tournament: MISSING })).toBe('TOURNAMENT_NOT_FOUND');
		const down = await importTournament(red, { tournament: DOWN });
		expect([down.status, errorOf(down).code]).toEqual([502, 'LIMITLESS_UNAVAILABLE']);
		expect(await code({ tournament: CUSTOM })).toBe('UNSUPPORTED_FORMAT');
		expect(await code({ tournament: SUNDAY, player: 'gary' })).toBe('PLAYER_NOT_FOUND');
		// Blue's six is none of Red's teams, unless Red picks the team.
		expect(await code({ tournament: SUNDAY, player: 'Blue' })).toBe('NO_MATCHING_TEAM');
		expect(
			(await importTournament(red, { tournament: SUNDAY, player: 'Blue', teamId })).status
		).toBe(202);

		const green = await signUp(server, 'green@example.com');
		expect(await code({ tournament: SUNDAY }, green)).toBe('NO_LIMITLESS_ALIAS');
		expect(await code({ tournament: SUNDAY, player: 'redvgc', teamId }, green)).toBe(
			'TEAM_NOT_FOUND'
		);
		expect(publisher.publish).toHaveBeenCalledTimes(1);
	});

	it('follows at most three running tournaments', async () => {
		const ids: string[] = [];
		for (const externalId of [
			'111111111111111111111111',
			'222222222222222222222222',
			'333333333333333333333333',
		]) {
			// eslint-disable-next-line no-await-in-loop -- one import after another
			const queued = (await importTournament(red, { tournament: externalId, follow: true }))
				.body as TournamentImport;
			expect(queued.tournament.entry.followed).toBe(true);
			ids.push(queued.tournament.id);
		}
		const fourth = await importTournament(red, {
			tournament: '444444444444444444444444',
			follow: true,
		});
		expect([fourth.status, errorOf(fourth).code]).toEqual([409, 'FOLLOW_LIMIT']);
		const sunday = (
			(await request(server).get('/api/v1/tournaments?followed=false').set('Cookie', red))
				.body as TournamentPage
		).items[0];
		expect(sunday?.name).toBe('Sunday Cup');
		expect(errorOf(await follow(red, sunday?.id ?? '')).code).toBe('FOLLOW_LIMIT');

		const stop = await request(server)
			.delete(`/api/v1/tournaments/${ids[0]}/follow`)
			.set('Cookie', red);
		expect(stop.status).toBe(204);
		const followed = await follow(red, sunday?.id ?? '');
		expect(followed.status).toBe(202);
		expect((followed.body as TournamentImport).tournament.entry.followed).toBe(true);
		expect(publisher.publish).toHaveBeenLastCalledWith('import.limitless', {
			jobId: (followed.body as TournamentImport).job.id,
		});

		// A finished tournament has nothing left to follow.
		await app
			.get<Database>(DATABASE)
			.update(tournaments)
			.set({ finishedAt: new Date('2026-11-03T00:00:00.000Z') })
			.where(eq(tournaments.id, ids[0] ?? ''));
		expect(errorOf(await follow(red, ids[0] ?? '')).code).toBe('TOURNAMENT_FINISHED');
		const page = (await request(server).get('/api/v1/tournaments?followed=true').set('Cookie', red))
			.body as TournamentPage;
		expect(page.total).toBe(3);
	});

	it("lists a tournament's players with their team sheets, best placing first", async () => {
		const standings = (query = '') =>
			request(server)
				.get(`/api/v1/tournaments/limitless/${SUNDAY}/standings${query}`)
				.set('Cookie', red);
		const first = await standings('?pageSize=1');
		expect(first.status).toBe(200);
		const page = first.body as LimitlessStandingPage;
		expect([page.tournament.name, page.total, page.items.map((item) => item.player)]).toEqual([
			'Sunday Cup',
			2,
			['bluevgc'],
		]);
		expect(page.items[0]?.team.map((member) => [member.mon.name, member.moves])).toEqual(
			RAIN.map((name) => [name, ['Protect']])
		);
		const one = (await standings('?player=RED')).body as LimitlessStandingPage;
		expect(one.items.map((item) => [item.player, item.placing])).toEqual([['redvgc', 5]]);

		const missing = await request(server)
			.get(`/api/v1/tournaments/limitless/${MISSING}/standings`)
			.set('Cookie', red);
		expect(errorOf(missing).code).toBe('TOURNAMENT_NOT_FOUND');
		const invalid = await request(server)
			.get('/api/v1/tournaments/limitless/abc/standings')
			.set('Cookie', red);
		expect(errorOf(invalid).code).toBe('VALIDATION_ERROR');
	});

	it("lists Limitless's tournaments of a format with the user's imports, and keeps tournaments private", async () => {
		const found = await request(server)
			.get(`/api/v1/tournaments/limitless?formatId=${FORMAT}&pageSize=2`)
			.set('Cookie', red);
		expect(found.status).toBe(200);
		const page = found.body as LimitlessTournamentPage;
		expect(page.items.map((item) => [item.name, item.tournamentId !== null])).toEqual([
			['Weekly #1', true],
			['Weekly #2', false],
		]);
		expect(page.hasMore).toBe(true);
		const named = async (q: string, pageSize = 20) =>
			(
				await request(server)
					.get('/api/v1/tournaments/limitless')
					.query({ formatId: FORMAT, q, pageSize })
					.set('Cookie', red)
			).body as LimitlessTournamentPage;
		const weekly = await named('weekly', 1);
		expect([weekly.items.map((item) => item.name), weekly.hasMore]).toEqual([['Weekly #1'], true]);
		const cafe = await named('cafe CUP');
		expect([cafe.items.map((item) => item.name), cafe.hasMore]).toEqual([
			['Pokémon Café Cup'],
			false,
		]);
		expect((await named('regionals')).items).toEqual([]);
		const unknown = await request(server)
			.get('/api/v1/tournaments/limitless?formatId=gen1ou')
			.set('Cookie', red);
		expect(errorOf(unknown).code).toBe('FORMAT_NOT_FOUND');

		const sundayId = page.items[0]?.tournamentId ?? '';
		const own = await request(server).get(`/api/v1/tournaments/${sundayId}`).set('Cookie', red);
		expect(own.status).toBe(200);
		const gary = await signUp(server, 'gary@example.com');
		const foreign = await request(server)
			.get(`/api/v1/tournaments/${sundayId}`)
			.set('Cookie', gary);
		expect(errorOf(foreign).code).toBe('TOURNAMENT_NOT_FOUND');
	});
});
