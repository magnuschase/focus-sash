import type { Server } from 'node:http';
import type {
	PlannedOpponent,
	PlannedOpponentPage,
	PlannedOpponentsImport,
} from '@focus-sash/contracts';
import { games, replays, type Database } from '@focus-sash/db';
import { HttpError, type IPokepasteUpload, type Pokepaste } from '@focus-sash/integrations';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { and, eq } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { DATABASE } from '../src/database/database.tokens';
import { PASTE_SOURCE, PASTE_UPLOADER } from '../src/modules/teams/teams.tokens';
import { errorOf } from './apiError';
import { signUp } from './auth';
import { createTestApp } from './createTestApp';
import { seedSpecies } from './seedSpecies';

const FORMAT = 'gen9championsvgc2026regmc';
const TEAM = ['Garchomp', 'Kingambit', 'Sneasler', 'Amoonguss', 'Basculegion', 'Gholdengo'];
const SUN = ['charizard', 'torkoal', 'venusaur', 'pelipper', 'archaludon', 'incineroar'];

const member = (speciesId: string) => ({ speciesId });

/** Never reaches pokepast.es: answers every upload with the same link. */
const pasteUploader = vi.fn((_upload: IPokepasteUpload) =>
	Promise.resolve('https://pokepast.es/00000000000000ff')
);

const sheet = (...species: string[]) =>
	species.map((name) => `${name} @ Sitrus Berry\nAbility: Drought\n- Protect\n`).join('\n');
/** Stands in for pokepast.es, by paste id. */
const PASTES: Record<string, Pokepaste> = {
	'00000000000000a1': {
		title: 'Sun by Wolfe',
		author: 'Wolfe',
		notes: 'Torkoal sets sun',
		paste: sheet('Charizard', 'Torkoal'),
	},
	'00000000000000a2': { title: '', author: 'Aaron', notes: '', paste: sheet('Pelipper') },
	'00000000000000a3': { title: '', author: '', notes: '', paste: sheet('Rillaboom', 'Farigiraf') },
	'00000000000000a4': { title: 'Glitch', author: '', notes: '', paste: sheet('Missingno') },
};
const pasteSource = (id: string) =>
	PASTES[id]
		? Promise.resolve(PASTES[id])
		: Promise.reject(new HttpError(`https://pokepast.es/${id}/json`, 404));

describe('matchup planner (integration)', () => {
	let app: NestExpressApplication;
	let server: Server;
	let red: string;
	let blue: string;
	let teamId: string;
	let bestOfThree: string;
	let sunId: string;

	const plannerOf = (cookie: string, query = `teamId=${teamId}`) =>
		request(server).get(`/api/v1/planned-opponents?${query}`).set('Cookie', cookie);
	const create = (cookie: string, body: object) =>
		request(server)
			.post('/api/v1/planned-opponents')
			.set('Cookie', cookie)
			.send({ teamId, ...body });
	const noteMatch = async (
		opponent: string,
		six: string[],
		results: Array<'WIN' | 'LOSS'>,
		playedAt: string
	) =>
		(
			(
				await request(server)
					.post('/api/v1/matches')
					.set('Cookie', red)
					.send({
						teamId,
						opponentName: opponent,
						bestOf: results.length === 1 ? 1 : 3,
						playedAt,
						opponentTeam: six.map(member),
						games: results.map((result) => ({ result, picks: [], opponentPicks: [] })),
					})
			).body as { id: string }
		).id;

	beforeAll(async () => {
		app = await createTestApp({
			override: (builder) =>
				builder
					.overrideProvider(PASTE_SOURCE)
					.useValue(pasteSource)
					.overrideProvider(PASTE_UPLOADER)
					.useValue(pasteUploader),
		});
		server = app.getHttpServer();
		await seedSpecies(app, [
			['garchomp', 'Garchomp', 445],
			['kingambit', 'Kingambit', 983],
			['sneasler', 'Sneasler', 903],
			['amoonguss', 'Amoonguss', 591],
			['basculegion', 'Basculegion', 902],
			['gholdengo', 'Gholdengo', 1000],
			['charizard', 'Charizard', 6],
			['torkoal', 'Torkoal', 324],
			['venusaur', 'Venusaur', 3],
			['pelipper', 'Pelipper', 279],
			['archaludon', 'Archaludon', 1018],
			['incineroar', 'Incineroar', 727],
			['rillaboom', 'Rillaboom', 812],
			['farigiraf', 'Farigiraf', 981],
			['rotomwash', 'Rotom-Wash', 479],
			['rotomheat', 'Rotom-Heat', 479],
		]);
		red = await signUp(server, 'red@example.com');
		blue = await signUp(server, 'blue@example.com');
		const team = await request(server)
			.post('/api/v1/teams')
			.set('Cookie', red)
			.send({ formatId: FORMAT, pasteText: TEAM.map((name) => `${name}\n- Protect\n`).join('\n') });
		teamId = (team.body as { id: string }).id;

		// The same six twice (a Bo1 win and a Bo3 lost 1–2), four of it once and three once.
		await noteMatch('Wolfe', SUN, ['WIN'], '2026-11-01T10:00:00.000Z');
		bestOfThree = await noteMatch(
			'Wolfe',
			[...SUN].reverse(),
			['WIN', 'LOSS', 'LOSS'],
			'2026-11-02T10:00:00.000Z'
		);
		await noteMatch(
			'Aaron',
			[...SUN.slice(0, 4), 'rillaboom', 'farigiraf'],
			['LOSS'],
			'2026-11-03T10:00:00.000Z'
		);
		await noteMatch(
			'Ian',
			[...SUN.slice(0, 3), 'rillaboom', 'farigiraf', 'gholdengo'],
			['WIN'],
			'2026-11-04T10:00:00.000Z'
		);
		await request(server)
			.post('/api/v1/archetypes')
			.set('Cookie', red)
			.send({
				formatId: FORMAT,
				name: 'Sun',
				color: 'AMBER',
				tagThreshold: 2,
				groups: [
					{ speciesIds: ['charizard'], weight: 1 },
					{ speciesIds: ['torkoal'], weight: 1 },
				],
			});
	});

	afterAll(async () => {
		await app?.close();
	});

	it('adds an opposing team with plans, and finds the matches played against it', async () => {
		const created = await create(red, {
			name: "Wolfe's Sun",
			notes: 'Torkoal sets sun; Venusaur sweeps.',
			color: 'ROSE',
			opponentTeam: SUN.map(member),
			plans: [
				{
					leads: ['sneasler', 'garchomp'],
					back: ['kingambit', 'gholdengo'],
					notes: 'Fake Out Torkoal',
				},
				{ leads: ['amoonguss', 'basculegion'] },
			],
			pasteUrl: 'pokepast.es/8A4D3C2B1E0F9A77/raw',
		});
		expect(created.status).toBe(201);
		const planned = created.body as PlannedOpponent;
		sunId = planned.id;
		expect(planned).toMatchObject({
			name: "Wolfe's Sun",
			color: 'ROSE',
			source: 'MANUAL',
			position: 0,
			version: 1,
			// The link it came from, as pokepast.es writes it.
			pasteUrl: 'https://pokepast.es/8a4d3c2b1e0f9a77',
		});
		const notAPaste = await create(red, {
			teamId,
			name: 'Elsewhere',
			opponentTeam: SUN.map(member),
			pasteUrl: 'https://pastebin.com/abc',
		});
		expect(errorOf(notAPaste).code).toBe('INVALID_PASTE_LINK');
		expect(planned.opponentTeam.map((entry) => entry.mon.name)).toEqual([
			'Charizard',
			'Torkoal',
			'Venusaur',
			'Pelipper',
			'Archaludon',
			'Incineroar',
		]);
		expect(
			planned.plans.map((plan) => [
				plan.leads.map((mon) => mon.name),
				plan.back.map((mon) => mon.name),
				plan.notes,
			])
		).toEqual([
			[['Sneasler', 'Garchomp'], ['Kingambit', 'Gholdengo'], 'Fake Out Torkoal'],
			[['Amoonguss', 'Basculegion'], [], ''],
		]);
		expect(planned.archetypes.map(({ name, color }) => [name, color])).toEqual([['Sun', 'AMBER']]);

		// Latest first: the four in common, then the same six twice; three in common is not enough.
		expect(
			planned.matches.map((match) => [match.opponentName, match.confidence, match.shared])
		).toEqual([
			['Aaron', 'POSSIBLE', 4],
			['Wolfe', 'CONFIRMED', 6],
			['Wolfe', 'CONFIRMED', 6],
		]);
		expect(planned.matches[1]).toMatchObject({
			id: bestOfThree,
			bestOf: 3,
			result: 'LOSS',
			score: { wins: 1, losses: 2 },
		});
		expect(planned.games).toEqual({
			confirmed: { games: 4, wins: 2, losses: 2, winPct: 50 },
			possible: { games: 1, wins: 0, losses: 1, winPct: 0 },
		});
	});

	it('links the Showdown replays a match has, private ones with their password', async () => {
		const db = app.get<Database>(DATABASE);
		const replay = {
			formatId: FORMAT,
			players: ['Red', 'Wolfe'],
			uploadedAt: new Date('2026-11-02T10:00:00.000Z'),
			log: '',
			raw: {} as never,
			parserVersion: 1,
		};
		await db.insert(replays).values([
			{ ...replay, id: 'gen9-public' },
			{ ...replay, id: 'gen9-private', password: 'secret' },
		]);
		const link = (gameNumber: number, replayId: string) =>
			db
				.update(games)
				.set({ replayId })
				.where(and(eq(games.matchId, bestOfThree), eq(games.gameNumber, gameNumber)));
		await link(1, 'gen9-public');
		await link(3, 'gen9-private');

		const { items } = (await plannerOf(red)).body as PlannedOpponentPage;
		const found = items.find((item) => item.id === sunId)?.matches ?? [];

		expect(found.find((match) => match.id === bestOfThree)?.replays).toEqual([
			{ gameNumber: 1, url: 'https://replay.pokemonshowdown.com/gen9-public' },
			{ gameNumber: 3, url: 'https://replay.pokemonshowdown.com/gen9-private-secretpw' },
		]);
		expect(found.find((match) => match.opponentName === 'Aaron')?.replays).toEqual([]);
	});

	it('keeps the stat spread of an opposing Pokémon', async () => {
		const created = await create(red, {
			name: 'Spreads',
			opponentTeam: [{ speciesId: 'charizard', evs: { hp: 32, spe: 2 } }, member('torkoal')],
		});

		expect(created.status).toBe(201);
		const body = created.body as PlannedOpponent;
		expect(body.opponentTeam.map((entry) => entry.evs)).toEqual([{ hp: 32, spe: 2 }, null]);
		// The tests after this one count the planner's teams.
		await request(server).delete(`/api/v1/planned-opponents/${body.id}`).set('Cookie', red);
	});

	it('keeps replays and videos with each plan, in order, and refuses what is not a link', async () => {
		const replay = 'https://replay.pokemonshowdown.com/gen9championsvgc2026regmcbo3-2715760937';
		const video = 'https://www.youtube.com/watch?v=abc123&t=754s';
		const plan = (links: object[]) => ({
			leads: ['gholdengo', 'garchomp'],
			back: ['kingambit'],
			links,
		});
		const created = await create(red, {
			name: 'Linked',
			opponentTeam: SUN.map(member),
			plans: [
				plan([{ url: ` ${replay} `, note: ' no switch, went great ' }, { url: video }]),
				plan([]),
			],
		});

		expect(created.status).toBe(201);
		const body = created.body as PlannedOpponent;
		expect(body.plans.map((entry) => entry.links)).toEqual([
			[
				{ url: replay, note: 'no switch, went great' },
				{ url: video, note: '' },
			],
			[],
		]);
		const edited = await request(server)
			.patch(`/api/v1/planned-opponents/${body.id}`)
			.set('Cookie', red)
			.send({
				version: body.version,
				name: 'Linked',
				opponentTeam: SUN.map(member),
				plans: [plan([{ url: video, note: 'from the regional' }])],
			});
		expect((edited.body as PlannedOpponent).plans.map((entry) => entry.links)).toEqual([
			[{ url: video, note: 'from the regional' }],
		]);

		const withPlan = (links: object[]) =>
			create(red, { name: 'Bad', opponentTeam: SUN.map(member), plans: [plan(links)] });
		const notLink = await withPlan([{ url: 'ftp://replays.example.com/1' }]);
		expect(notLink.status).toBe(400);
		expect(errorOf(notLink).code).toBe('VALIDATION_ERROR');
		expect((await withPlan(Array.from({ length: 11 }, () => ({ url: replay })))).status).toBe(400);
		expect((await withPlan([{ url: replay, note: 'x'.repeat(201) }])).status).toBe(400);
		// The tests after this one count the planner's teams.
		await request(server).delete(`/api/v1/planned-opponents/${body.id}`).set('Cookie', red);
	});

	it('uploads an opposing team as the editor holds it, without saving it', async () => {
		const upload = (cookie: string, body: object) =>
			request(server)
				.post('/api/v1/planned-opponents/pokepaste')
				.set('Cookie', cookie)
				.send({ teamId, name: "Wolfe's Sun", ...body });

		const uploaded = await upload(red, {
			author: 'red',
			opponentTeam: [
				{
					speciesId: 'charizard',
					item: 'Charizardite Y',
					nature: 'Timid',
					evs: { spa: 32, spe: 32 },
					moves: ['Heat Wave', 'Protect'],
				},
				member('torkoal'),
			],
		});
		expect(uploaded.status).toBe(200);
		expect(uploaded.body).toEqual({ url: 'https://pokepast.es/00000000000000ff' });
		const sent = pasteUploader.mock.calls.at(-1)?.[0];
		expect(sent).toMatchObject({ title: "Wolfe's Sun", author: 'red', notes: `Format: ${FORMAT}` });
		expect(sent?.paste).toBe(
			[
				'Charizard @ Charizardite Y',
				'Level: 50',
				'EVs: 32 SpA / 32 Spe',
				'Timid Nature',
				'- Heat Wave',
				'- Protect',
				'',
				'Torkoal',
				'Level: 50',
			].join('\n')
		);

		const unknown = await upload(red, { opponentTeam: [member('missingno')] });
		expect(errorOf(unknown).code).toBe('UNKNOWN_SPECIES');
		expect((await upload(red, { opponentTeam: [] })).status).toBe(400);
		expect(errorOf(await upload(blue, { opponentTeam: [member('torkoal')] })).code).toBe(
			'TEAM_NOT_FOUND'
		);
		pasteUploader.mockRejectedValueOnce(new HttpError('https://pokepast.es/create', 500));
		const down = await upload(red, { opponentTeam: [member('torkoal')] });
		expect(down.status).toBe(502);
	});

	it('keeps plans to the team and opponent teams to one of each Pokémon (rule 8)', async () => {
		const offTeam = await create(red, {
			name: 'Rain',
			opponentTeam: SUN.map(member),
			plans: [{ leads: ['sneasler', 'incineroar'], back: ['sneasler'] }],
		});
		expect(offTeam.status).toBe(400);
		expect(errorOf(offTeam).code).toBe('INVALID_PLAN');
		expect(errorOf(offTeam).details?.map((detail) => detail.field)).toEqual([
			'plans.0.leads.1',
			'plans.0.back.0',
		]);

		const twoRotoms = await create(red, {
			name: 'Rotoms',
			opponentTeam: ['rotomwash', 'rotomheat'].map(member),
		});
		expect(errorOf(twoRotoms).details?.map((detail) => detail.message)).toEqual([
			'Rotom-Heat is in the opponent team twice',
		]);
		expect(
			errorOf(await create(red, { name: 'Odd', opponentTeam: [member('missingno')] })).code
		).toBe('UNKNOWN_SPECIES');
		const noPlan = await create(red, { name: 'Empty', opponentTeam: [] });
		expect(errorOf(noPlan).code).toBe('VALIDATION_ERROR');

		// Another user's team, or a match of someone else's, is not found.
		expect(errorOf(await create(blue, { name: 'Sun', opponentTeam: SUN.map(member) })).code).toBe(
			'TEAM_NOT_FOUND'
		);
		const foreignMatch = await create(red, {
			name: 'Sun',
			opponentTeam: SUN.map(member),
			sourceMatchId: '00000000-0000-4000-8000-000000000000',
		});
		expect(errorOf(foreignMatch).code).toBe('MATCH_NOT_FOUND');
	});

	it('takes a team from a match, filters by Pokémon and keeps the order the user gives', async () => {
		const fromMatch = await create(red, {
			name: 'Aaron',
			opponentTeam: [...SUN.slice(0, 4), 'rillaboom', 'farigiraf'].map(member),
			sourceMatchId: bestOfThree,
		});
		expect(fromMatch.status).toBe(201);
		const aaron = fromMatch.body as PlannedOpponent;
		expect(aaron).toMatchObject({ source: 'FROM_MATCH', sourceMatchId: bestOfThree, position: 1 });
		// Or from a tournament's standings, but not from both.
		const fromTournament = await create(red, {
			name: 'Swiss R3 winner',
			opponentTeam: SUN.map(member),
			limitlessTournamentId: '6adef5e191617679e84a118f',
		});
		expect((fromTournament.body as PlannedOpponent).source).toBe('LIMITLESS');
		const fromOfficial = await create(red, {
			name: 'Gdansk top cut',
			opponentTeam: SUN.map(member),
			pokedataTournamentId: '1000080',
		});
		expect((fromOfficial.body as PlannedOpponent).source).toBe('POKEDATA');
		expect(
			errorOf(
				await create(red, {
					name: 'Not an id',
					opponentTeam: SUN.map(member),
					pokedataTournamentId: 'aaaaaaaaaaaaaaaaaaaaaaaa',
				})
			).code
		).toBe('VALIDATION_ERROR');
		expect(
			errorOf(
				await create(red, {
					name: 'Two tournaments',
					opponentTeam: SUN.map(member),
					limitlessTournamentId: '6adef5e191617679e84a118f',
					pokedataTournamentId: '1000080',
				})
			).code
		).toBe('VALIDATION_ERROR');
		await request(server)
			.delete(`/api/v1/planned-opponents/${(fromOfficial.body as PlannedOpponent).id}`)
			.set('Cookie', red);
		const both = await create(red, {
			name: 'Both',
			opponentTeam: SUN.map(member),
			sourceMatchId: bestOfThree,
			limitlessTournamentId: '6adef5e191617679e84a118f',
		});
		expect(errorOf(both).code).toBe('VALIDATION_ERROR');
		await request(server)
			.delete(`/api/v1/planned-opponents/${(fromTournament.body as PlannedOpponent).id}`)
			.set('Cookie', red);
		const rotom = (
			await create(red, { name: 'Rotom', opponentTeam: ['rotomwash', 'incineroar'].map(member) })
		).body as PlannedOpponent;

		const all = (await plannerOf(red)).body as PlannedOpponentPage;
		expect(all.items.map((item) => item.name)).toEqual(["Wolfe's Sun", 'Aaron', 'Rotom']);
		// Every Pokémon given has to be in the six; a form counts as its Pokémon.
		const withBoth = (await plannerOf(red, `teamId=${teamId}&species=incineroar&species=torkoal`))
			.body as PlannedOpponentPage;
		expect(withBoth.items.map((item) => item.name)).toEqual(["Wolfe's Sun"]);
		const anyRotom = (await plannerOf(red, `teamId=${teamId}&species=rotomheat`))
			.body as PlannedOpponentPage;
		expect(anyRotom.items.map((item) => item.name)).toEqual(['Rotom']);
		const paged = (await plannerOf(red, `teamId=${teamId}&page=2&pageSize=2`))
			.body as PlannedOpponentPage;
		expect([paged.total, paged.items.map((item) => item.name)]).toEqual([3, ['Rotom']]);

		const reorder = (ids: string[]) =>
			request(server)
				.post('/api/v1/planned-opponents/reorder')
				.set('Cookie', red)
				.send({ teamId, ids });
		expect((await reorder([rotom.id, sunId, aaron.id])).status).toBe(204);
		expect(((await plannerOf(red)).body as PlannedOpponentPage).items.map((i) => i.name)).toEqual([
			'Rotom',
			"Wolfe's Sun",
			'Aaron',
		]);
		const missing = await reorder([rotom.id, sunId]);
		expect(missing.status).toBe(400);
		expect(errorOf(missing).code).toBe('INVALID_ORDER');
		expect(errorOf(await reorder([rotom.id, sunId, sunId])).code).toBe('INVALID_ORDER');
		expect((await plannerOf(blue)).status).toBe(404);
	});

	it('edits from the version it was opened at (rule 4) and deletes', async () => {
		const edit = (cookie: string, version: number) =>
			request(server)
				.patch(`/api/v1/planned-opponents/${sunId}`)
				.set('Cookie', cookie)
				.send({
					version,
					name: "Wolfe's Sun",
					opponentTeam: SUN.slice(0, 5).map(member),
					plans: [{ leads: ['gholdengo', 'garchomp'], back: ['kingambit'], notes: 'Tailwind' }],
				});

		const edited = await edit(red, 1);
		expect(edited.status).toBe(200);
		const after = edited.body as PlannedOpponent;
		expect(after.version).toBe(2);
		// The whole of it is replaced: no notes and no colour given, none kept.
		expect(after.notes).toBe('');
		expect(after.color).toBeNull();
		expect(after.plans.map((plan) => plan.leads.map((mon) => mon.speciesId))).toEqual([
			['gholdengo', 'garchomp'],
		]);
		// Five of the six known: none confirmed, every match with four of them possible.
		expect(after.matches.map((match) => match.confidence)).toEqual([
			'POSSIBLE',
			'POSSIBLE',
			'POSSIBLE',
		]);

		const read = await request(server).get(`/api/v1/planned-opponents/${sunId}`).set('Cookie', red);
		expect((read.body as PlannedOpponent).version).toBe(2);
		const foreign = await request(server)
			.get(`/api/v1/planned-opponents/${sunId}`)
			.set('Cookie', blue);
		expect(errorOf(foreign).code).toBe('PLANNED_OPPONENT_NOT_FOUND');

		const stale = await edit(red, 1);
		expect(stale.status).toBe(409);
		expect(errorOf(stale).code).toBe('STALE_VERSION');
		expect(errorOf(await edit(blue, 2)).code).toBe('PLANNED_OPPONENT_NOT_FOUND');

		const deleted = await request(server)
			.delete(`/api/v1/planned-opponents/${sunId}`)
			.set('Cookie', red);
		expect(deleted.status).toBe(204);
		expect((await edit(red, 2)).status).toBe(404);
	});

	it('adds a team for each pokepast.es link, and says which it left out and why', async () => {
		const own = await request(server)
			.post('/api/v1/teams')
			.set('Cookie', red)
			.send({ formatId: FORMAT, pasteText: TEAM.map((name) => `${name}\n- Protect\n`).join('\n') });
		const ownTeamId = (own.body as { id: string }).id;
		const importPastes = (cookie: string, body: object) =>
			request(server)
				.post('/api/v1/planned-opponents/imports')
				.set('Cookie', cookie)
				.send({ teamId: ownTeamId, ...body });

		const imported = await importPastes(red, {
			pasteUrls: [
				'https://pokepast.es/00000000000000a1',
				'https://pastebin.com/abcdef12',
				'pokepast.es/00000000000000A2/raw',
				'https://pokepast.es/00000000000000a1',
				'https://pokepast.es/00000000000000a3',
				'https://pokepast.es/00000000000000a4',
				'https://pokepast.es/00000000000000ff',
			],
			color: 'SKY',
		});
		expect(imported.status).toBe(201);
		const body = imported.body as PlannedOpponentsImport;
		// Named by the title, else the author, else the first two Pokémon; each paste once.
		expect(body.added.map(({ name, pasteUrl }) => [name, pasteUrl])).toEqual([
			['Sun by Wolfe', 'https://pokepast.es/00000000000000a1'],
			['Aaron', 'https://pokepast.es/00000000000000a2'],
			['Rillaboom & Farigiraf', 'https://pokepast.es/00000000000000a3'],
		]);
		expect(body.skipped).toEqual([
			{ pasteUrl: 'https://pastebin.com/abcdef12', reason: 'Not a pokepast.es link' },
			{ pasteUrl: 'https://pokepast.es/00000000000000a4', reason: 'Unknown species: Missingno' },
			{
				pasteUrl: 'https://pokepast.es/00000000000000ff',
				reason: 'That pokepast.es paste does not exist',
			},
		]);

		const planner = (await plannerOf(red, `teamId=${ownTeamId}`)).body as PlannedOpponentPage;
		expect(planner.items.map((item) => [item.name, item.position, item.color])).toEqual([
			['Sun by Wolfe', 0, 'SKY'],
			['Aaron', 1, 'SKY'],
			['Rillaboom & Farigiraf', 2, 'SKY'],
		]);
		expect(planner.items[0]).toMatchObject({
			source: 'MANUAL',
			notes: 'Torkoal sets sun',
			plans: [],
			opponentTeam: [
				{ mon: { speciesId: 'charizard' }, item: 'Sitrus Berry', ability: 'Drought' },
				{ mon: { speciesId: 'torkoal' }, item: 'Sitrus Berry', moves: ['Protect'] },
			],
		});

		const again = await importPastes(red, {
			pasteUrls: ['https://pokepast.es/00000000000000a2', 'https://pokepast.es/00000000000000ff'],
		});
		expect(again.body as PlannedOpponentsImport).toEqual({
			added: [],
			skipped: [
				{ pasteUrl: 'https://pokepast.es/00000000000000a2', reason: 'Already in the planner' },
				{
					pasteUrl: 'https://pokepast.es/00000000000000ff',
					reason: 'That pokepast.es paste does not exist',
				},
			],
		});

		expect(
			errorOf(await importPastes(blue, { pasteUrls: ['https://pokepast.es/00000000000000a3'] }))
				.code
		).toBe('TEAM_NOT_FOUND');
		expect((await importPastes(red, { pasteUrls: [] })).status).toBe(400);
	});

	it('tags an opposing team by hand: a tag taken off stays off whatever its six fits', async () => {
		const planned = (await create(red, { name: 'Sun again', opponentTeam: SUN.map(member) }))
			.body as PlannedOpponent;
		expect(planned.archetypes.map(({ id: _id, ...tag }) => tag)).toEqual([
			{ name: 'Sun', color: 'AMBER', assignedBy: 'AUTO' },
		]);
		const sun = planned.archetypes[0]?.id ?? '';
		const tag = (cookie: string, body: object) =>
			request(server)
				.put(`/api/v1/planned-opponents/${planned.id}/archetypes`)
				.set('Cookie', cookie)
				.send(body);
		const tagsOf = (response: { body: unknown }) =>
			(response.body as PlannedOpponent).archetypes.map(({ name, assignedBy }) => [
				name,
				assignedBy,
			]);

		const retagged = await tag(red, { archetypeIds: [], names: ['Fake Out Bros'] });
		expect(retagged.status).toBe(200);
		expect(tagsOf(retagged)).toEqual([['Fake Out Bros', 'USER']]);
		// Tags are not an edit of its notes, six or plans.
		expect((retagged.body as PlannedOpponent).version).toBe(planned.version);

		const edited = await request(server)
			.patch(`/api/v1/planned-opponents/${planned.id}`)
			.set('Cookie', red)
			.send({ version: planned.version, name: 'Sun again', opponentTeam: SUN.map(member) });
		expect(tagsOf(edited)).toEqual([['Fake Out Bros', 'USER']]);

		expect(tagsOf(await tag(red, { archetypeIds: [sun] }))).toEqual([['Sun', 'USER']]);
		expect(errorOf(await tag(red, { archetypeIds: [planned.id] })).code).toBe('UNKNOWN_ARCHETYPE');
		expect(errorOf(await tag(blue, { archetypeIds: [] })).code).toBe('PLANNED_OPPONENT_NOT_FOUND');
	});
});
