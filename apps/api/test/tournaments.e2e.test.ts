import type { Server } from 'node:http';
import type {
	LimitlessStandingPage,
	LimitlessTournamentPage,
	PokedataTournamentPage,
	TeamFileInput,
	TournamentImport,
	TournamentPage,
} from '@focus-sash/contracts';
import { tournaments, type Database } from '@focus-sash/db';
import {
	HttpError,
	LimitlessDetailsSchema,
	LimitlessStandingsSchema,
	PokedataRosterSchema,
	PokedataStandingsSchema,
	toPokedataTournament,
	type IPokedataEvent,
	type LimitlessTournament,
} from '@focus-sash/integrations';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { eq } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { DATABASE } from '../src/database/database.tokens';
import { JOB_PUBLISHER } from '../src/messaging/messaging.tokens';
import type { ILimitlessSource } from '../src/modules/tournaments/LimitlessSource.interface';
import type { IPokedataSource } from '../src/modules/tournaments/PokedataSource.interface';
import { LIMITLESS_SOURCE, POKEDATA_SOURCE } from '../src/modules/tournaments/tournaments.tokens';
import { errorOf } from './apiError';
import { signUp } from './auth';
import { createTestApp } from './createTestApp';
import type { FakeJobPublisher } from './fakeJobPublisher';
import { seedSpecies } from './seedSpecies';

const FORMAT = 'gen9championsvgc2026regmc';
const FORMAT_MD = 'gen9championsvgc2026regmd';
const TEAM = ['Garchomp', 'Kingambit', 'Sneasler', 'Amoonguss', 'Basculegion', 'Gholdengo'];
const RAIN = ['Pelipper', 'Archaludon', 'Basculegion', 'Kingambit', 'Amoonguss', 'Gholdengo'];
const SUNDAY = 'aaaaaaaaaaaaaaaaaaaaaaaa';
const CUSTOM = 'bbbbbbbbbbbbbbbbbbbbbbbb';
const CUSTOM_MC = 'bbbbbbbbbbbbbbbbbbbbbb01';
const CUSTOM_MD = 'bbbbbbbbbbbbbbbbbbbbbb02';
const OLD = '8888888888888888888888aa';
const OTHER_GAME = '8888888888888888888888bb';
const MISSING = 'cccccccccccccccccccccccc';
const DOWN = 'dddddddddddddddddddddddd';
const RUNNING = '9999999999999999999999aa';

const sheet = (names: string[]) =>
	names.map((name) => ({
		id: name.toLowerCase(),
		name,
		item: 'Sitrus Berry',
		ability: null,
		attacks: ['Protect'],
		nature: 'Jolly',
	}));

const listed = (format: string, id: string, name: string, day: number): LimitlessTournament => ({
	id,
	game: 'VGC',
	format,
	name,
	date: `2026-11-${String(day).padStart(2, '0')}T18:00:00.000Z`,
	players: 32,
});

/** Limitless's latest tournaments by format, newest first. */
const latest: Record<string, LimitlessTournament[]> = {
	'M-C': [
		listed('M-C', SUNDAY, 'Weekly #2', 9),
		listed('M-C', 'eeeeeeeeeeeeeeeeeeeeeeee', 'Weekly #1', 2),
		listed('M-C', 'ffffffffffffffffffffffff', 'Pokémon Café Cup', 1),
	],
	CUSTOM: [
		listed('CUSTOM', CUSTOM_MD, 'Friday Fight (Reg M-D)', 8),
		listed('CUSTOM', CUSTOM, 'Friday Fight', 7),
		listed('CUSTOM', CUSTOM_MC, 'Friday Fight REG MC', 6),
	],
};

const NAMES: Record<string, string> = {
	[SUNDAY]: 'Sunday Cup',
	[CUSTOM_MC]: 'Friday Fight REG MC',
	[CUSTOM_MD]: 'Friday Fight (Reg M-D)',
};
const FORMATS: Record<string, string> = {
	[CUSTOM]: 'CUSTOM',
	[CUSTOM_MC]: 'CUSTOM',
	[CUSTOM_MD]: 'CUSTOM',
	[OTHER_GAME]: 'CUSTOM',
	[OLD]: 'SVI',
};

/** Limitless as recorded: every 24-hex id is an M-C tournament, except the special ones. */
const limitless: ILimitlessSource = {
	latestTournaments: (format) => Promise.resolve(latest[format] ?? []),
	details: (id) => {
		// Limitless answers 400 for a tournament it does not know, and for one not over yet.
		if (id === MISSING) {
			return Promise.reject(new HttpError(`limitless/${id}`, 400, 'Tournament not found.'));
		}
		if (id === RUNNING) {
			return Promise.reject(
				new HttpError(`limitless/${id}`, 400, 'Tournament is not finished yet.')
			);
		}
		if (id === DOWN) {
			return Promise.reject(new HttpError(`limitless/${id}`, 503));
		}
		return Promise.resolve(
			LimitlessDetailsSchema.parse({
				id,
				game: id === OTHER_GAME ? 'PTCG' : 'VGC',
				format: FORMATS[id] ?? 'M-C',
				name: NAMES[id] ?? `Cup ${id.slice(0, 4)}`,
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

const OFFICIAL = '1000080';
const OFFICIAL_LINK = `https://www.pokedata.ovh/standings2/${OFFICIAL}/Masters`;
const OFFICIAL_MISSING = '1000404';
const OFFICIAL_DOWN = '1000503';

const pokedataEvents: IPokedataEvent[] = [
	{
		id: OFFICIAL,
		name: '2027 Gdańsk Regional',
		startsAt: new Date('2026-10-31T12:00:00Z'),
		endsAt: new Date('2026-11-01T12:00:00Z'),
	},
	{
		id: '1000076',
		name: '2027 Nice Regional',
		startsAt: new Date('2026-10-17T12:00:00Z'),
		endsAt: new Date('2026-10-18T12:00:00Z'),
	},
];

const pokedataSheet = (names: string[]) =>
	names.map((name) => ['1', '000', 'Jolly', null, 'Pressure', name, 'Sitrus Berry', ['Protect']]);

const officialTournament = toPokedataTournament(
	PokedataStandingsSchema.parse({
		tournament: { title: '2027 Gdańsk Regional', date: 'October 31-November 1, 2026', day1: 2 },
		standings: {
			players: [
				{
					n: 'Red Oak',
					c: 'PL',
					s: [1, 1, 0],
					i: 4,
					r: [
						[8, 3, 1],
						[8, 0, 1],
					],
				},
				{
					n: 'Blue Oak',
					c: 'PL',
					s: [1, 1, 0],
					i: 8,
					r: [
						[4, 0, 1],
						[4, 3, 1],
					],
				},
			],
		},
	}),
	PokedataRosterSchema.parse([
		{ n: 'Red Oak', c: 'PL', d: 'M', tl: pokedataSheet(TEAM) },
		{ n: 'Blue Oak', c: 'PL', d: 'M', tl: pokedataSheet(RAIN) },
	])
);

/** Pokedata as recorded: every number is that tournament, except the special ones. */
const pokedata: IPokedataSource = {
	events: () => Promise.resolve(pokedataEvents),
	tournament: (id) => {
		if (id === OFFICIAL_MISSING) {
			return Promise.reject(new HttpError(`pokedata/${id}`, 404));
		}
		if (id === OFFICIAL_DOWN) {
			return Promise.reject(new HttpError(`pokedata/${id}`, 503));
		}
		return Promise.resolve(officialTournament);
	},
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
			override: (builder) =>
				builder
					.overrideProvider(LIMITLESS_SOURCE)
					.useValue(limitless)
					.overrideProvider(POKEDATA_SOURCE)
					.useValue(pokedata),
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
		// Limitless shares a tournament only once it is over.
		const running = await importTournament(red, { tournament: RUNNING });
		expect([running.status, errorOf(running).code]).toEqual([409, 'TOURNAMENT_NOT_FINISHED']);
		expect(errorOf(running).message).toBe(
			'Limitless shares a tournament only once it is over: import it after its last round.'
		);
		const down = await importTournament(red, { tournament: DOWN });
		expect([down.status, errorOf(down).code]).toEqual([502, 'LIMITLESS_UNAVAILABLE']);
		expect(await code({ tournament: OLD })).toBe('UNSUPPORTED_FORMAT');
		expect(await code({ tournament: OTHER_GAME })).toBe('UNSUPPORTED_FORMAT');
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

	it('imports a custom tournament in the format of the team the user played', async () => {
		const brock = await signUp(server, 'brock@example.com');
		const addTeam = async (formatId: string) =>
			(
				(
					await request(server)
						.post('/api/v1/teams')
						.set('Cookie', brock)
						.send({ formatId, pasteText: TEAM.map((name) => `${name}\n- Protect\n`).join('\n') })
				).body as { id: string }
			).id;
		const imported = async (tournament: string, pickedTeamId?: string) => {
			const queued = await importTournament(brock, {
				tournament,
				player: 'redvgc',
				teamId: pickedTeamId,
			});
			expect(queued.status).toBe(202);
			const { formatId, entry } = (queued.body as TournamentImport).tournament;
			return [entry.team.id, formatId];
		};
		const inMd = await addTeam(FORMAT_MD);
		expect(await imported(CUSTOM)).toEqual([inMd, FORMAT_MD]);

		// With the same six in two regulations, the one in the tournament's name decides.
		const inMc = await addTeam(FORMAT);
		expect(await imported(CUSTOM_MD)).toEqual([inMd, FORMAT_MD]);
		expect(await imported(CUSTOM_MC)).toEqual([inMc, FORMAT]);
		// The name is only a hint: a team the user picks may be of any format.
		expect(await imported(CUSTOM_MC, inMd)).toEqual([inMd, FORMAT_MD]);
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
			['Weekly #2', true],
			['Friday Fight', false],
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
		expect([weekly.items.map((item) => item.name), weekly.hasMore]).toEqual([['Weekly #2'], true]);
		const cafe = await named('cafe CUP');
		expect([cafe.items.map((item) => item.name), cafe.hasMore]).toEqual([
			['Pokémon Café Cup'],
			false,
		]);
		expect((await named('regionals')).items).toEqual([]);
		// Custom ones are listed too, unless their name gives another regulation.
		expect((await named('fight')).items.map((item) => [item.name, item.custom])).toEqual([
			['Friday Fight', true],
			['Friday Fight REG MC', true],
		]);
		expect(cafe.items[0]?.custom).toBe(false);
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

	it('imports an official tournament from Pokedata: found by the RK9 name, in the format of the team', async () => {
		const search = async (q: string) =>
			(
				await request(server)
					.get('/api/v1/tournaments/pokedata')
					.query({ q, pageSize: 5 })
					.set('Cookie', red)
			).body as PokedataTournamentPage;
		expect(await search('gdansk')).toEqual({
			items: [
				{
					externalId: OFFICIAL,
					name: '2027 Gdańsk Regional',
					url: OFFICIAL_LINK,
					startsAt: '2026-10-31T12:00:00.000Z',
					tournamentId: null,
				},
			],
			page: 1,
			pageSize: 5,
			hasMore: false,
		});

		expect(errorOf(await importTournament(red, { tournament: OFFICIAL_LINK })).code).toBe(
			'NO_RK9_ALIAS'
		);
		await request(server)
			.post('/api/v1/me/aliases')
			.set('Cookie', red)
			.send({ platform: 'RK9', handle: 'Red Oak' });

		const queued = await importTournament(red, { tournament: OFFICIAL_LINK });
		expect(queued.status).toBe(202);
		const { job, tournament } = queued.body as TournamentImport;
		expect(job).toMatchObject({ kind: 'LIMITLESS_TOURNAMENT', status: 'QUEUED', teamId });
		expect(tournament).toMatchObject({
			source: 'POKEDATA',
			externalId: OFFICIAL,
			name: '2027 Gdańsk Regional',
			url: OFFICIAL_LINK,
			formatId: FORMAT,
			players: 2,
			startsAt: '2026-10-31T12:00:00.000Z',
			entry: {
				team: { id: teamId },
				player: 'Red Oak [PL]',
				playerName: 'Red Oak',
				placing: 1,
				record: { wins: 1, losses: 1, ties: 0 },
			},
		});
		expect((await search('gdansk')).items[0]?.tournamentId).toBe(tournament.id);
	});

	it('says why a Pokedata tournament cannot be imported', async () => {
		const code = async (body: object) => errorOf(await importTournament(red, body)).code;
		const link = (id: string) => `https://pokedata.ovh/standings2/${id}`;
		expect(
			await code({ tournament: 'https://www.pokedata.ovh/standingsVGC/0000195/masters/' })
		).toBe('INVALID_TOURNAMENT_LINK');
		expect(await code({ tournament: link(OFFICIAL_MISSING) })).toBe('TOURNAMENT_NOT_FOUND');
		const down = await importTournament(red, { tournament: link(OFFICIAL_DOWN) });
		expect([down.status, errorOf(down).code]).toEqual([502, 'POKEDATA_UNAVAILABLE']);
		expect(await code({ tournament: link(OFFICIAL), player: 'Gary Oak' })).toBe('PLAYER_NOT_FOUND');
		// Blue's six is none of Red's teams.
		expect(await code({ tournament: link(OFFICIAL), player: 'blue oak' })).toBe('NO_MATCHING_TEAM');
	});

	it("takes nothing about a tournament from another user's team file", async () => {
		const externalId = '1000090';
		const misty = await signUp(server, 'misty@example.com');
		const forged: TeamFileInput = {
			kind: 'focus-sash.team',
			version: 1,
			exportedAt: '2026-11-05T12:00:00.000Z',
			team: {
				name: 'Other regulation',
				formatId: FORMAT_MD,
				pasteUrl: null,
				pasteText: TEAM.map((name) => `${name}\n- Protect\n`).join('\n'),
			},
			aliases: [],
			archetypes: [],
			tournaments: [
				{
					source: 'POKEDATA',
					externalId,
					name: 'Not its name',
					startsAt: '2020-01-01T12:00:00.000Z',
					players: 1,
					organizer: 'Nobody',
					phases: [],
					finishedAt: '2020-01-02T12:00:00.000Z',
					entry: null,
				},
			],
			matches: [],
			plannedOpponents: [],
		};
		const uploaded = await request(server)
			.post('/api/v1/team-files')
			.set('Cookie', misty)
			.send({ file: forged });
		expect(uploaded.status).toBe(201);

		const queued = await importTournament(red, {
			tournament: `https://www.pokedata.ovh/standings2/${externalId}/Masters`,
		});
		expect(queued.status).toBe(202);
		expect((queued.body as TournamentImport).tournament).toMatchObject({
			name: '2027 Gdańsk Regional',
			startsAt: '2026-10-31T12:00:00.000Z',
			players: 2,
			organizer: null,
			formatId: FORMAT,
			finished: false,
			entry: { team: { id: teamId } },
		});
	});

	it("lists an official tournament's players with their team sheets, best placing first", async () => {
		const standings = async (query: object) =>
			(
				await request(server)
					.get(`/api/v1/tournaments/pokedata/${OFFICIAL}/standings`)
					.query(query)
					.set('Cookie', red)
			).body as LimitlessStandingPage;

		const first = await standings({ pageSize: 1 });
		expect(first).toMatchObject({
			tournament: {
				externalId: OFFICIAL,
				name: '2027 Gdańsk Regional',
				url: OFFICIAL_LINK,
				startsAt: '2026-10-31T12:00:00.000Z',
				players: 2,
			},
			page: 1,
			pageSize: 1,
			total: 2,
		});
		expect(first.items).toHaveLength(1);
		expect(first.items[0]).toMatchObject({
			player: 'Red Oak [PL]',
			name: 'Red Oak',
			placing: 1,
			record: { wins: 1, losses: 1, ties: 0 },
		});
		expect(first.items[0]?.team.map(({ mon }) => mon.speciesId)).toEqual(
			TEAM.map((name) => name.toLowerCase())
		);
		expect(
			(await standings({ player: 'blue oak [pl]' })).items.map(({ placing }) => placing)
		).toEqual([2]);

		const invalid = await request(server)
			.get('/api/v1/tournaments/pokedata/not-a-number/standings')
			.set('Cookie', red);
		expect(invalid.status).toBe(400);
		const down = await request(server)
			.get(`/api/v1/tournaments/pokedata/${OFFICIAL_DOWN}/standings`)
			.set('Cookie', red);
		expect([down.status, errorOf(down).code]).toEqual([502, 'POKEDATA_UNAVAILABLE']);
	});
});
