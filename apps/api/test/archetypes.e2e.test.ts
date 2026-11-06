import type { Server } from 'node:http';
import type {
	Archetype,
	ArchetypeSuggestionPage,
	ArchetypeMatrix,
	ArchetypePage,
	Match,
	MatchPage,
	MatchTag,
	TeamArchetypes,
} from '@focus-sash/contracts';
import { items, species, type Database } from '@focus-sash/db';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DATABASE } from '../src/database/database.tokens';
import { errorOf } from './apiError';
import { promoteToAdmin, signUp } from './auth';
import { createTestApp } from './createTestApp';
import { seedSpecies } from './seedSpecies';

const FORMAT = 'gen9championsvgc2026regmc';
const TEAM = ['Garchomp', 'Kingambit', 'Sneasler', 'Amoonguss', 'Basculegion', 'Gholdengo'];

const sun = {
	formatId: FORMAT,
	name: 'Sun',
	description: 'Charizard or Torkoal setting sun for Venusaur.',
	color: 'AMBER',
	tagThreshold: 3,
	groups: [
		// Either setter, counted once.
		{ speciesIds: ['charizard', 'torkoal'], weight: 2, required: true },
		{ speciesIds: ['venusaur'], weight: 1 },
	],
};
/** Archaludon weighs enough on its own, but rain needs its setter. */
const rain = {
	formatId: FORMAT,
	name: 'Rain',
	tagThreshold: 2,
	groups: [
		{ speciesIds: ['pelipper'], weight: 1, required: true },
		{ speciesIds: ['archaludon'], weight: 2 },
	],
};

describe('archetypes and match tags (integration)', () => {
	let app: NestExpressApplication;
	let server: Server;
	let red: string;
	let admin: string;
	let teamId: string;
	let sunMatch: string;
	let sunId: string;

	const archetypesOf = (cookie: string) =>
		request(server)
			.get('/api/v1/archetypes')
			.set('Cookie', cookie)
			.then((response) => response.body as ArchetypePage);
	const save = (cookie: string, body: object, archetypeId?: string) =>
		archetypeId
			? request(server).put(`/api/v1/archetypes/${archetypeId}`).set('Cookie', cookie).send(body)
			: request(server).post('/api/v1/archetypes').set('Cookie', cookie).send(body);
	const tagsOf = async (matchId: string) => {
		const page = (await request(server).get(`/api/v1/matches?teamId=${teamId}`).set('Cookie', red))
			.body as MatchPage;
		return (page.items.find((match) => match.id === matchId)?.tags ?? []).map((tag) => [
			tag.name,
			tag.assignedBy,
			tag.score,
		]);
	};
	const noteMatch = async (opponent: string, six: string[]) =>
		(
			await request(server)
				.post('/api/v1/matches')
				.set('Cookie', red)
				.send({
					teamId,
					opponentName: opponent,
					bestOf: 1,
					playedAt: '2026-11-01T14:00:00.000Z',
					opponentTeam: six.map((speciesId) => ({ speciesId })),
					games: [{ result: 'WIN', picks: [], opponentPicks: [] }],
				})
		).body as Match;

	beforeAll(async () => {
		app = await createTestApp();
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
		]);
		red = await signUp(server, 'red@example.com');
		admin = await signUp(server, 'oak@example.com');
		await promoteToAdmin(app, 'oak@example.com');
		const team = await request(server)
			.post('/api/v1/teams')
			.set('Cookie', red)
			.send({ formatId: FORMAT, pasteText: TEAM.map((name) => `${name}\n- Protect\n`).join('\n') });
		teamId = (team.body as { id: string }).id;
		sunMatch = (await noteMatch('Blue', ['charizard', 'venusaur', 'incineroar'])).id;
	});

	afterAll(async () => {
		await app?.close();
	});

	it('tags the matches whose opponent team fits a new archetype (rule 7)', async () => {
		const created = await save(red, sun);
		expect(created.status).toBe(201);
		const archetype = created.body as Archetype;
		sunId = archetype.id;
		expect(archetype).toMatchObject({
			name: 'Sun',
			color: 'AMBER',
			preset: false,
			tagThreshold: 3,
			matches: 1,
		});
		expect(
			archetype.groups.map((group) => [
				group.pokemon.map((mon) => mon.name),
				group.weight,
				group.required,
			])
		).toEqual([
			[['Charizard', 'Torkoal'], 2, true],
			[['Venusaur'], 1, false],
		]);
		expect(await tagsOf(sunMatch)).toEqual([['Sun', 'AUTO', 3]]);

		// A match noted later is tagged as it is saved; one that does not fit is not.
		const torkoal = await noteMatch('Green', ['torkoal', 'venusaur']);
		const neither = await noteMatch('Gold', ['incineroar', 'pelipper']);
		// Its tags carry its colour.
		expect(torkoal.tags.map((tag) => [tag.name, tag.color])).toEqual([['Sun', 'AMBER']]);
		expect(neither.tags).toEqual([]);

		const filtered = await request(server)
			.get(`/api/v1/matches?teamId=${teamId}&archetypeId=${sunId}`)
			.set('Cookie', red);
		expect((filtered.body as MatchPage).total).toBe(2);
	});

	it('keeps presets to admins and archetypes to their owner', async () => {
		const notAdmin = await save(red, { ...rain, preset: true });
		expect(notAdmin.status).toBe(403);
		expect(errorOf(notAdmin).code).toBe('PRESET_ADMIN_ONLY');

		const preset = await save(admin, { ...rain, preset: true });
		expect(preset.status).toBe(201);
		const rainId = (preset.body as Archetype).id;
		// Every user has the preset, and it tags their matches too.
		const seen = await archetypesOf(red);
		expect(seen.items.map((item) => [item.name, item.preset])).toEqual([
			['Rain', true],
			['Sun', false],
		]);
		expect(errorOf(await save(red, rain, rainId)).code).toBe('PRESET_ADMIN_ONLY');

		const gary = await signUp(server, 'gary@example.com');
		expect((await archetypesOf(gary)).items.map((item) => item.name)).toEqual(['Rain']);
		const foreign = await save(gary, sun, sunId);
		expect(foreign.status).toBe(404);
		expect(errorOf(foreign).code).toBe('ARCHETYPE_NOT_FOUND');

		const taken = await save(red, { ...sun, name: 'sun' });
		expect(taken.status).toBe(409);
		expect(errorOf(taken).code).toBe('ARCHETYPE_NAME_TAKEN');
	});

	it('lets the user tag by hand, and a tag taken off stays off when tagging runs again', async () => {
		const setTags = (archetypeIds: string[]) =>
			request(server)
				.put(`/api/v1/matches/${sunMatch}/archetypes`)
				.set('Cookie', red)
				.send({ archetypeIds });

		const off = await setTags([]);
		expect(off.status).toBe(200);
		expect(off.body as MatchTag[]).toEqual([]);
		// Editing the archetype tags every match again, but not this one.
		await save(red, { ...sun, description: 'Sun teams' }, sunId);
		expect(await tagsOf(sunMatch)).toEqual([]);

		const back = await setTags([sunId]);
		expect((back.body as MatchTag[]).map((tag) => [tag.name, tag.assignedBy, tag.score])).toEqual([
			['Sun', 'USER', 3],
		]);
		const unknown = await setTags(['00000000-0000-4000-8000-000000000000']);
		expect(unknown.status).toBe(400);
		expect(errorOf(unknown).code).toBe('UNKNOWN_ARCHETYPE');
	});

	it('tags a match by name: an existing archetype, or a new tag given by hand only', async () => {
		const match = (await noteMatch('Silver', ['incineroar', 'kingambit'])).id;
		const tag = (body: object) =>
			request(server).put(`/api/v1/matches/${match}/archetypes`).set('Cookie', red).send(body);

		const named = await tag({ archetypeIds: [], names: ['Balance', 'sun', ' balance '] });
		expect(named.status).toBe(200);
		expect((named.body as MatchTag[]).map((t) => [t.name, t.assignedBy])).toEqual([
			['Balance', 'USER'],
			['Sun', 'USER'],
		]);
		const balance = (await archetypesOf(red)).items.find((item) => item.name === 'Balance');
		expect(balance).toMatchObject({ preset: false, tagThreshold: null, groups: [], matches: 1 });

		// Naming it again tags with the same one; and it never tags a match by itself.
		const again = await tag({ archetypeIds: [], names: ['BALANCE'] });
		expect((again.body as MatchTag[]).map((t) => t.archetypeId)).toEqual([balance?.id]);
		expect((await noteMatch('Crystal', ['incineroar', 'kingambit'])).tags).toEqual([]);
		// Gary's tags of the same name are his own.
		const gary = await signUp(server, 'gary-tags@example.com');
		expect((await archetypesOf(gary)).items.map((item) => item.name)).toEqual(['Rain']);

		const handOnly = await save(red, {
			formatId: FORMAT,
			name: 'Goodstuffs',
			tagThreshold: null,
			groups: [],
		});
		expect(handOnly.status).toBe(201);
		const mixed = await save(red, { ...sun, name: 'Half', tagThreshold: null });
		expect(errorOf(mixed).code).toBe('VALIDATION_ERROR');
	});

	it('records the team against each archetype, and every team against every archetype', async () => {
		const stats = await request(server)
			.get(`/api/v1/analytics/archetypes?teamId=${teamId}`)
			.set('Cookie', red);
		expect(stats.status).toBe(200);
		const body = stats.body as TeamArchetypes;
		expect(
			body.archetypes.map((row) => [
				row.archetype.name,
				row.archetype.color,
				row.archetype.byHand,
				row.matches.games,
				row.games.wins,
			])
		).toEqual([
			['Sun', 'AMBER', false, 2, 2],
			['Balance', null, true, 1, 1],
		]);
		expect(body.untaggedMatches).toBe(2);

		const matrix = await request(server)
			.get(`/api/v1/analytics/archetype-matrix?formatId=${FORMAT}`)
			.set('Cookie', red);
		expect(matrix.status).toBe(200);
		const grid = matrix.body as ArchetypeMatrix;
		expect(grid.teams.map((team) => team.id)).toEqual([teamId]);
		expect(grid.archetypes.map(({ name, color }) => [name, color])).toEqual([
			['Sun', 'AMBER'],
			['Balance', null],
		]);
		expect(grid.cells.find((cell) => cell.archetypeId === sunId)).toEqual({
			teamId,
			archetypeId: sunId,
			games: 2,
			wins: 2,
			losses: 0,
			winPct: 100,
		});
		const someoneElse = await signUp(server, 'gary-matrix@example.com');
		const empty = await request(server)
			.get(`/api/v1/analytics/archetype-matrix?formatId=${FORMAT}`)
			.set('Cookie', someoneElse);
		expect(empty.body as ArchetypeMatrix).toEqual({ teams: [], archetypes: [], cells: [] });
	});

	it('checks an archetype before saving it and deletes it with its tags', async () => {
		const unreachable = await save(red, { ...sun, name: 'Big Sun', tagThreshold: 9 });
		expect(unreachable.status).toBe(400);
		expect(errorOf(unreachable).code).toBe('VALIDATION_ERROR');
		const missing = await save(red, {
			...sun,
			name: 'Odd',
			groups: [{ speciesIds: ['venusaur', 'missingno'], weight: 3 }],
		});
		expect(errorOf(missing).code).toBe('UNKNOWN_SPECIES');
		expect(errorOf(missing).details?.map((detail) => detail.field)).toEqual([
			'groups.0.speciesIds.1',
		]);
		const twice = await save(red, {
			...sun,
			name: 'Twice',
			groups: [
				{ speciesIds: ['charizard', 'torkoal'], weight: 2 },
				{ speciesIds: ['torkoal'], weight: 1 },
			],
		});
		expect(errorOf(twice).code).toBe('VALIDATION_ERROR');
		const colour = await save(red, { ...sun, name: 'Gold', color: 'GOLD' });
		expect(errorOf(colour).details?.map((detail) => detail.field)).toEqual(['color']);

		const deleted = await request(server).delete(`/api/v1/archetypes/${sunId}`).set('Cookie', red);
		expect(deleted.status).toBe(204);
		expect(await tagsOf(sunMatch)).toEqual([]);
	});

	it('scores a row once and needs every required row', async () => {
		const doubleWeather = await save(red, {
			formatId: FORMAT,
			name: 'Double weather',
			tagThreshold: 2,
			groups: [
				{ speciesIds: ['charizard', 'torkoal'], weight: 1 },
				{ speciesIds: ['pelipper'], weight: 1 },
			],
		});
		expect(doubleWeather.status).toBe(201);
		const tagged = async (six: string[]) =>
			(await noteMatch('Lyra', six)).tags.map((tag) => [tag.name, tag.score]);

		// Both sun setters fill one row: that is sun, not double weather.
		expect(await tagged(['charizard', 'torkoal', 'incineroar'])).toEqual([]);
		expect(await tagged(['torkoal', 'pelipper'])).toEqual([['Double weather', 2]]);
		// Archaludon reaches Rain's threshold, but without Pelipper it is not rain.
		expect(await tagged(['archaludon', 'incineroar'])).toEqual([]);
		expect(await tagged(['pelipper', 'archaludon'])).toEqual([['Rain', 3]]);
	});

	it('counts a Mega form only when the team sheet holds its stone or it mega evolved', async () => {
		const db = app.get<Database>(DATABASE);
		await seedSpecies(app, [['gengar', 'Gengar', 94]]);
		await db.insert(species).values({
			id: 'gengarmega',
			num: 94,
			name: 'Gengar-Mega',
			baseSpecies: 'Gengar',
			forme: 'Mega',
			types: ['Ghost', 'Poison'],
			spriteId: 'gengar-mega',
			isMega: true,
		});
		await db.insert(items).values({
			id: 'gengarite',
			num: 656,
			name: 'Gengarite',
			spriteNum: 0,
			megaEvolvesTo: 'Gengar-Mega',
		});
		const perishTrap = await save(red, {
			formatId: FORMAT,
			name: 'Perish trap',
			tagThreshold: 1,
			groups: [{ speciesIds: ['gengarmega'], weight: 1, required: true }],
		});
		expect(perishTrap.status).toBe(201);
		const tagsOfNoted = async (
			opponentTeam: Array<{ speciesId: string; item?: string }>,
			opponentPicks: Array<{ speciesId: string; megaEvolved: boolean }> = []
		) =>
			(
				(
					await request(server)
						.post('/api/v1/matches')
						.set('Cookie', red)
						.send({
							teamId,
							opponentName: 'Morty',
							bestOf: 1,
							playedAt: '2026-11-02T14:00:00.000Z',
							opponentTeam,
							games: [{ result: 'LOSS', picks: [], opponentPicks }],
						})
				).body as Match
			).tags.map((tag) => tag.name);

		// Any Gengar is not a Mega Gengar.
		expect(await tagsOfNoted([{ speciesId: 'gengar' }, { speciesId: 'incineroar' }])).toEqual([]);
		expect(
			await tagsOfNoted([{ speciesId: 'gengar', item: 'Leftovers' }, { speciesId: 'incineroar' }])
		).toEqual([]);
		expect(await tagsOfNoted([{ speciesId: 'gengar', item: 'Gengarite' }])).toEqual([
			'Perish trap',
		]);
		expect(
			await tagsOfNoted(
				[{ speciesId: 'gengar' }, { speciesId: 'incineroar' }],
				[
					{ speciesId: 'gengar', megaEvolved: true },
					{ speciesId: 'incineroar', megaEvolved: false },
				]
			)
		).toEqual(['Perish trap']);
	});

	it('suggests a pair the opponents bring together that no archetype tags yet', async () => {
		for (const opponent of ['Kris', 'Ethan', 'Lyra']) {
			// eslint-disable-next-line no-await-in-loop -- matches noted one after another
			await noteMatch(opponent, ['amoonguss', 'gholdengo', 'kingambit']);
		}
		const response = await request(server)
			.get(`/api/v1/archetypes/suggestions?formatId=${FORMAT}`)
			.set('Cookie', red);
		expect(response.status).toBe(200);
		const [first] = (response.body as ArchetypeSuggestionPage).items;
		expect(first).toMatchObject({ name: 'Amoonguss + Gholdengo', tagThreshold: 4, matches: 3 });
		expect(
			first?.groups.map((group) => [group.pokemon.map((mon) => mon.speciesId), group.weight])
		).toEqual([
			[['amoonguss'], 2],
			[['gholdengo'], 2],
			[['kingambit'], 1],
		]);
	});
});
