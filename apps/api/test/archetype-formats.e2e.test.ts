import type { Server } from 'node:http';
import type {
	Archetype,
	ArchetypePage,
	Match,
	MatchPage,
	MatchTag,
	PlannedOpponent,
	PlannedOpponentPage,
	Team,
} from '@focus-sash/contracts';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { errorOf } from './apiError';
import { promoteToAdmin, signUp } from './auth';
import { createTestApp } from './createTestApp';
import { seedSpecies } from './seedSpecies';

const MB = 'gen9championsvgc2026regmb';
const MC = 'gen9championsvgc2026regmc';
const MD = 'gen9championsvgc2026regmd';
const TEAM = ['Garchomp', 'Kingambit', 'Sneasler', 'Amoonguss', 'Basculegion', 'Gholdengo'];
const sun = {
	name: 'Sun',
	tagThreshold: 1,
	groups: [{ speciesIds: ['torkoal'], weight: 1 }],
};

describe('archetypes across formats (integration)', () => {
	let app: NestExpressApplication;
	let server: Server;
	let red: string;
	let admin: string;
	/** Red's team and match against Torkoal in each format. */
	const teams: Record<string, string> = {};
	const sunMatches: Record<string, string> = {};
	let sunId: string;

	const save = (cookie: string, body: object, archetypeId?: string) =>
		archetypeId
			? request(server).put(`/api/v1/archetypes/${archetypeId}`).set('Cookie', cookie).send(body)
			: request(server).post('/api/v1/archetypes').set('Cookie', cookie).send(body);
	const listed = async (formatId?: string) =>
		(
			(
				await request(server)
					.get('/api/v1/archetypes')
					.query(formatId ? { formatId } : {})
					.set('Cookie', red)
			).body as ArchetypePage
		).items.map(({ name, formatIds }) => [name, formatIds]);
	const noteMatch = async (formatId: string, opponentName: string, six: string[]) =>
		(
			await request(server)
				.post('/api/v1/matches')
				.set('Cookie', red)
				.send({
					teamId: teams[formatId],
					opponentName,
					bestOf: 1,
					playedAt: '2026-12-01T14:00:00.000Z',
					opponentTeam: six.map((speciesId) => ({ speciesId })),
					games: [{ result: 'WIN', picks: [], opponentPicks: [] }],
				})
		).body as Match;
	const tagsOf = async (formatId: string) => {
		const page = (
			await request(server).get(`/api/v1/matches?teamId=${teams[formatId]}`).set('Cookie', red)
		).body as MatchPage;
		return (page.items.find((match) => match.id === sunMatches[formatId])?.tags ?? []).map(
			(tag) => [tag.name, tag.assignedBy]
		);
	};
	const tag = (matchId: string | undefined, body: object) =>
		request(server)
			.put(`/api/v1/matches/${matchId}/archetypes`)
			.set('Cookie', red)
			.send({ archetypeIds: [], ...body });

	beforeAll(async () => {
		app = await createTestApp();
		server = app.getHttpServer();
		await seedSpecies(
			app,
			[...TEAM, 'Torkoal', 'Pelipper', 'Incineroar'].map(
				(name, index): [string, string, number] => [name.toLowerCase(), name, index + 1]
			)
		);
		red = await signUp(server, 'red@example.com');
		admin = await signUp(server, 'oak@example.com');
		await promoteToAdmin(app, 'oak@example.com');
		for (const formatId of [MC, MD]) {
			// eslint-disable-next-line no-await-in-loop -- one team after another
			const team = await request(server)
				.post('/api/v1/teams')
				.set('Cookie', red)
				.send({ formatId, pasteText: TEAM.map((name) => `${name}\n- Protect\n`).join('\n') });
			teams[formatId] = (team.body as Team).id;
			// eslint-disable-next-line no-await-in-loop -- into the team just added
			sunMatches[formatId] = (await noteMatch(formatId, 'Blue', ['torkoal', 'incineroar'])).id;
		}
	});

	afterAll(async () => {
		await app?.close();
	});

	it('applies to every format by default, and counts its matches by format', async () => {
		const created = await save(red, sun);
		expect(created.status).toBe(201);
		const archetype = created.body as Archetype;
		sunId = archetype.id;
		expect(archetype).toMatchObject({
			formatIds: [],
			matches: 2,
			matchesByFormat: [
				{ formatId: MC, matches: 1 },
				{ formatId: MD, matches: 1 },
			],
		});
		expect(await tagsOf(MC)).toEqual([['Sun', 'AUTO']]);
		expect(await tagsOf(MD)).toEqual([['Sun', 'AUTO']]);
	});

	it('lists what applies to a format: restricted to it, or to none', async () => {
		await save(red, {
			...sun,
			name: 'Rain of M-C',
			formatIds: [MC],
			tagThreshold: null,
			groups: [],
		});
		await save(red, {
			...sun,
			name: 'Rain of both',
			formatIds: [MC, MD],
			tagThreshold: null,
			groups: [],
		});
		// Presets can be restricted too.
		await save(admin, {
			...sun,
			name: 'Preset of M-B',
			formatIds: [MB],
			tagThreshold: null,
			groups: [],
			preset: true,
		});
		expect(await listed()).toEqual([
			['Preset of M-B', [MB]],
			['Rain of both', [MC, MD]],
			['Rain of M-C', [MC]],
			['Sun', []],
		]);
		expect(await listed(MD)).toEqual([
			['Rain of both', [MC, MD]],
			['Sun', []],
		]);
		expect(await listed(MB)).toEqual([
			['Preset of M-B', [MB]],
			['Sun', []],
		]);
	});

	it('refuses to tag with an archetype of other formats', async () => {
		const page = (await request(server).get('/api/v1/archetypes').set('Cookie', red))
			.body as ArchetypePage;
		const rain = page.items.find((item) => item.name === 'Rain of M-C')?.id;
		const refused = await tag(sunMatches[MD], { archetypeIds: [rain] });
		expect(refused.status).toBe(400);
		expect(errorOf(refused).code).toBe('UNKNOWN_ARCHETYPE');
		expect((await tag(sunMatches[MC], { archetypeIds: [sunId, rain] })).status).toBe(200);
		await tag(sunMatches[MC], { archetypeIds: [sunId] });
	});

	it('has one archetype of a name in a format', async () => {
		const taken = await save(red, { ...sun, name: 'SUN', formatIds: [MD] });
		expect(taken.status).toBe(409);
		expect(errorOf(taken).code).toBe('ARCHETYPE_NAME_TAKEN');
		const unknown = await save(red, { ...sun, name: 'Odd', formatIds: [MC, 'gen1ou'] });
		expect(errorOf(unknown).code).toBe('FORMAT_NOT_FOUND');
		expect(errorOf(unknown).details?.map((detail) => detail.field)).toEqual(['formatIds.1']);
		// Another user may have the name.
		expect((await save(admin, sun)).status).toBe(201);

		// Two saved at once: only one of them gets the name.
		const both = await Promise.all([
			save(red, { ...sun, name: 'Twice' }),
			save(red, { ...sun, name: 'twice' }),
		]);
		expect(both.map((response) => response.status).sort()).toEqual([201, 409]);
		const twice = both.find((response) => response.status === 201)?.body as Archetype;
		await request(server).delete(`/api/v1/archetypes/${twice.id}`).set('Cookie', red);
	});

	it('takes its tags off where it no longer applies, and tags again where it does', async () => {
		// Given by hand to an M-D match and an M-D planned opponent.
		await tag(sunMatches[MD], { archetypeIds: [sunId] });
		const planned = (
			await request(server)
				.post('/api/v1/planned-opponents')
				.set('Cookie', red)
				.send({
					teamId: teams[MD],
					name: 'Rain',
					notes: '',
					opponentTeam: [{ speciesId: 'pelipper' }],
					plans: [],
				})
		).body as PlannedOpponent;
		const tagPlanned = (body: object) =>
			request(server)
				.put(`/api/v1/planned-opponents/${planned.id}/archetypes`)
				.set('Cookie', red)
				.send(body);
		expect((await tagPlanned({ archetypeIds: [sunId] })).status).toBe(200);

		const restricted = await save(red, { ...sun, formatIds: [MC] }, sunId);
		expect(restricted.body as Archetype).toMatchObject({
			formatIds: [MC],
			matches: 1,
			matchesByFormat: [{ formatId: MC, matches: 1 }],
		});
		expect(await tagsOf(MC)).toEqual([['Sun', 'USER']]);
		expect(await tagsOf(MD)).toEqual([]);
		const planner = (
			await request(server).get(`/api/v1/planned-opponents?teamId=${teams[MD]}`).set('Cookie', red)
		).body as PlannedOpponentPage;
		expect(planner.items[0]?.archetypes).toEqual([]);
		expect(errorOf(await tagPlanned({ archetypeIds: [sunId] })).code).toBe('UNKNOWN_ARCHETYPE');
		expect((await noteMatch(MD, 'Green', ['torkoal'])).tags).toEqual([]);
	});

	it('makes a tag typed on a match apply to every format, unless its name is in others', async () => {
		await tag(sunMatches[MD], { names: ['Balance', 'sun'] });
		expect(await listed(MD)).toEqual([
			['Balance', []],
			['Rain of both', [MC, MD]],
			// M-C has a Sun of its own: this one is M-D's.
			['sun', [MD]],
		]);
		expect((await tag(sunMatches[MC], { names: ['balance', 'Sun'] })).body as MatchTag[]).toEqual([
			expect.objectContaining({ name: 'Balance' }),
			expect.objectContaining({ name: 'Sun', archetypeId: sunId }),
		]);
		// M-C's cannot apply to every format again while M-D has its own.
		expect(errorOf(await save(red, sun, sunId)).code).toBe('ARCHETYPE_NAME_TAKEN');
		expect((await save(red, { ...sun, formatIds: [MB, MC] }, sunId)).status).toBe(200);
	});
});
