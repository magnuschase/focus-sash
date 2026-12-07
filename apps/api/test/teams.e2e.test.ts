import type { Server } from 'node:http';
import type { ParsedPaste, Team, TeamPage } from '@focus-sash/contracts';
import { HttpError, type IPokepasteUpload, type Pokepaste } from '@focus-sash/integrations';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { PASTE_SOURCE, PASTE_UPLOADER } from '../src/modules/teams/teams.tokens';
import { errorOf } from './apiError';
import { signUp } from './auth';
import { createTestApp } from './createTestApp';
import { seedItems } from './seedItems';
import { seedSpecies } from './seedSpecies';

const FORMAT = 'gen9championsvgc2026regmc';
const SUN_PASTE_ID = '00000000000000aa';
const UPLOADED_PASTE = 'https://pokepast.es/00000000000000ff';

const paste = (...species: string[]) =>
	species
		.map(
			(name) => `${name} @ Sitrus Berry\nAbility: Intimidate\nEVs: 252 HP\n- Protect\n- Fake Out\n`
		)
		.join('\n');

const pasteSource = (id: string): Promise<Pokepaste> => {
	if (id === SUN_PASTE_ID) {
		return Promise.resolve({
			title: 'Sun Room',
			author: 'ash',
			notes: '',
			paste: paste('Torkoal', 'Lilligant'),
		});
	}
	return Promise.reject(new HttpError(`https://pokepast.es/${id}/json`, 404));
};

/** Never reaches pokepast.es: answers every upload with the same link. */
const pasteUploader = vi.fn((_upload: IPokepasteUpload) => Promise.resolve(UPLOADED_PASTE));

describe('teams (integration)', () => {
	let app: NestExpressApplication;
	let server: Server;
	let ash: string;
	let gary: string;

	const importTeam = (cookie: string, body: Record<string, unknown>) =>
		request(server).post('/api/v1/teams').set('Cookie', cookie).send(body);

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
			['incineroar', 'Incineroar', 727],
			['rillaboom', 'Rillaboom', 812],
			['torkoal', 'Torkoal', 324],
			['lilligant', 'Lilligant', 549],
			['ogerponwellspring', 'Ogerpon-Wellspring', 1017],
			['ogerponhearthflame', 'Ogerpon-Hearthflame', 1017],
		]);
		await seedItems(app, [['sitrusberry', 'Sitrus Berry', 448]]);
		ash = await signUp(server, 'ash@example.com');
		gary = await signUp(server, 'gary@example.com');
	});

	afterAll(async () => {
		await app?.close();
	});

	it('imports a team from pasted text with members, spreads and a Location header', async () => {
		const response = await importTeam(ash, {
			name: 'Goodstuffs',
			formatId: FORMAT,
			pasteText: paste('Incineroar', 'Rillaboom'),
		});

		expect(response.status).toBe(201);
		const team = response.body as Team;
		expect(response.headers.location).toBe(`/api/v1/teams/${team.id}`);
		expect(team).toMatchObject({ name: 'Goodstuffs', formatId: FORMAT, isActive: true });
		expect(team.members).toHaveLength(2);
		expect(team.members[0]).toMatchObject({
			slot: 1,
			species: { id: 'incineroar', spriteId: 'incineroar' },
			item: 'Sitrus Berry',
			itemSpriteNum: 448,
			evs: { hp: 252 },
			moves: ['Protect', 'Fake Out'],
		});
	});

	it('imports from a pokepast.es link, named after the paste title, without stealing the active slot', async () => {
		const response = await importTeam(ash, {
			formatId: FORMAT,
			pasteUrl: `https://pokepast.es/${SUN_PASTE_ID}`,
		});

		expect(response.status).toBe(201);
		expect(response.body as Team).toMatchObject({ name: 'Sun Room', isActive: false });

		const missing = await importTeam(ash, {
			formatId: FORMAT,
			pasteUrl: 'https://pokepast.es/00000000000000ff',
		});
		expect(missing.status).toBe(400);
		expect(errorOf(missing).code).toBe('PASTE_NOT_FOUND');
	});

	it('enforces the paste rules: one source, known species, species clause', async () => {
		const both = await importTeam(ash, {
			formatId: FORMAT,
			pasteText: paste('Incineroar'),
			pasteUrl: `https://pokepast.es/${SUN_PASTE_ID}`,
		});
		expect(both.status).toBe(400);
		expect(errorOf(both).code).toBe('VALIDATION_ERROR');

		const unknown = await importTeam(ash, {
			formatId: FORMAT,
			pasteText: paste('Incineroar', 'Missingno'),
		});
		expect(errorOf(unknown)).toMatchObject({
			code: 'UNKNOWN_SPECIES',
			details: [expect.objectContaining({ field: 'members.2' })],
		});

		const clause = await importTeam(ash, {
			formatId: FORMAT,
			pasteText: paste('Ogerpon-Wellspring', 'Ogerpon-Hearthflame'),
		});
		expect(clause.status).toBe(400);
		expect(errorOf(clause).code).toBe('SPECIES_CLAUSE');
	});

	it('reads a paste without saving a team, e.g. an opponent sheet for match notes', async () => {
		const parse = (body: object) =>
			request(server).post('/api/v1/teams/parse').set('Cookie', gary).send(body);

		const fromLink = await parse({ pasteUrl: `https://pokepast.es/${SUN_PASTE_ID}` });
		expect(fromLink.status).toBe(200);
		expect(fromLink.body as ParsedPaste).toEqual({
			title: 'Sun Room',
			author: 'ash',
			notes: null,
			members: ['Torkoal', 'Lilligant'].map((name) => ({
				species: { id: name.toLowerCase(), name, spriteId: name.toLowerCase() },
				item: 'Sitrus Berry',
				ability: 'Intimidate',
				nature: null,
				evs: { hp: 252 },
				moves: ['Protect', 'Fake Out'],
			})),
		});
		const teams = await request(server).get('/api/v1/teams').set('Cookie', gary);
		expect((teams.body as TeamPage).total).toBe(0);

		const fromText = await parse({ pasteText: paste('Incineroar') });
		expect((fromText.body as ParsedPaste).members.map((m) => m.species.name)).toEqual([
			'Incineroar',
		]);
		expect(errorOf(await parse({ pasteText: paste('Missingno') })).code).toBe('UNKNOWN_SPECIES');
	});

	it('lists, filters and paginates only the signed-in user’s teams; others get 404', async () => {
		const page = await request(server).get('/api/v1/teams?pageSize=1').set('Cookie', ash);
		const body = page.body as TeamPage;
		expect(body).toMatchObject({ page: 1, pageSize: 1, total: 2 });
		// The active team comes first.
		expect(body.items[0]?.isActive).toBe(true);

		const search = await request(server).get('/api/v1/teams?q=sun').set('Cookie', ash);
		expect((search.body as TeamPage).items.map((team) => team.name)).toEqual(['Sun Room']);

		const garyTeams = await request(server).get('/api/v1/teams').set('Cookie', gary);
		expect((garyTeams.body as TeamPage).total).toBe(0);
		const foreign = await request(server)
			.get(`/api/v1/teams/${body.items[0]?.id}`)
			.set('Cookie', gary);
		expect(foreign.status).toBe(404);
	});

	it('activates, archives (deactivating), restores, renames and deletes a team', async () => {
		const list = (await request(server).get('/api/v1/teams').set('Cookie', ash)).body as TeamPage;
		const sun = list.items.find((team) => team.name === 'Sun Room') as Team;
		const goodstuffs = list.items.find((team) => team.name === 'Goodstuffs') as Team;

		const activated = await request(server)
			.post(`/api/v1/teams/${sun.id}/activate`)
			.set('Cookie', ash);
		expect((activated.body as Team).isActive).toBe(true);
		const previous = await request(server).get(`/api/v1/teams/${goodstuffs.id}`).set('Cookie', ash);
		expect((previous.body as Team).isActive).toBe(false);

		const archived = await request(server)
			.post(`/api/v1/teams/${sun.id}/archive`)
			.set('Cookie', ash);
		expect(archived.body as Team).toMatchObject({
			isActive: false,
			archivedAt: expect.any(String) as string,
		});
		const refused = await request(server)
			.post(`/api/v1/teams/${sun.id}/activate`)
			.set('Cookie', ash);
		expect(refused.status).toBe(409);
		expect(errorOf(refused).code).toBe('TEAM_ARCHIVED');

		const hidden = await request(server).get('/api/v1/teams').set('Cookie', ash);
		expect((hidden.body as TeamPage).total).toBe(1);
		const withArchived = await request(server)
			.get('/api/v1/teams?includeArchived=true')
			.set('Cookie', ash);
		expect((withArchived.body as TeamPage).total).toBe(2);

		const restored = await request(server)
			.post(`/api/v1/teams/${sun.id}/restore`)
			.set('Cookie', ash);
		expect((restored.body as Team).archivedAt).toBeNull();

		const renamed = await request(server)
			.patch(`/api/v1/teams/${sun.id}`)
			.set('Cookie', ash)
			.send({ name: 'Sun' });
		expect((renamed.body as Team).name).toBe('Sun');

		// A match filed under it keeps it, until it is deleted with its matches (rule 6).
		await request(server)
			.post('/api/v1/matches')
			.set('Cookie', ash)
			.send({
				teamId: sun.id,
				opponentName: 'Blue',
				bestOf: 1,
				playedAt: '2026-11-01T10:00:00.000Z',
				games: [{ result: 'WIN' }],
			});
		const kept = await request(server).delete(`/api/v1/teams/${sun.id}`).set('Cookie', ash);
		expect(kept.status).toBe(409);
		expect(errorOf(kept).code).toBe('TEAM_HAS_MATCHES');
		const deleted = await request(server)
			.delete(`/api/v1/teams/${sun.id}?withMatches=true`)
			.set('Cookie', ash);
		expect(deleted.status).toBe(204);
		const matchesLeft = await request(server).get('/api/v1/matches').set('Cookie', ash);
		expect((matchesLeft.body as { total: number }).total).toBe(0);
		const gone = await request(server).get(`/api/v1/teams/${sun.id}`).set('Cookie', ash);
		expect(gone.status).toBe(404);
	});

	it('changes the nature and Stat Points of a member within their limits, and the paste with them', async () => {
		const list = (await request(server).get('/api/v1/teams').set('Cookie', ash)).body as TeamPage;
		const goodstuffs = list.items.find((team) => team.name === 'Goodstuffs') as Team;
		const editMember = (cookie: string, slot: number, body: Record<string, unknown>) =>
			request(server)
				.patch(`/api/v1/teams/${goodstuffs.id}/members/${slot}`)
				.set('Cookie', cookie)
				.send(body);
		const spread = { hp: 32, atk: 32, def: 0, spa: 0, spd: 0, spe: 2 };

		const updated = await editMember(ash, 2, { nature: 'Adamant', evs: spread });
		expect(updated.status).toBe(200);
		expect((updated.body as Team).members[1]).toMatchObject({
			species: { id: 'rillaboom' },
			nature: 'Adamant',
			evs: { hp: 32, atk: 32, spe: 2 },
			moves: ['Protect', 'Fake Out'],
		});
		const exported = await request(server)
			.get(`/api/v1/team-files/${goodstuffs.id}`)
			.set('Cookie', ash);
		const { pasteText } = (exported.body as { team: { pasteText: string } }).team;
		expect(pasteText).toContain('Adamant Nature');
		expect(pasteText).toContain('EVs: 32 HP / 32 Atk / 2 Spe');

		const tooMany = await editMember(ash, 2, { evs: { ...spread, def: 32 } });
		expect(tooMany.status).toBe(400);
		expect(errorOf(tooMany).code).toBe('VALIDATION_ERROR');
		const overStat = await editMember(ash, 2, { evs: { ...spread, hp: 33, atk: 0 } });
		expect(overStat.status).toBe(400);
		const unknownNature = await editMember(ash, 2, { nature: 'Sleepy' });
		expect(unknownNature.status).toBe(400);
		const missing = await editMember(ash, 3, { nature: 'Bold' });
		expect(missing.status).toBe(404);
		expect(errorOf(missing).code).toBe('TEAM_MEMBER_NOT_FOUND');
		const foreign = await editMember(gary, 1, { nature: 'Bold' });
		expect(foreign.status).toBe(404);
		expect(errorOf(foreign).code).toBe('TEAM_NOT_FOUND');
	});

	it('uploads a team to pokepast.es as an open or closed team sheet', async () => {
		const list = (await request(server).get('/api/v1/teams').set('Cookie', ash)).body as TeamPage;
		const goodstuffs = list.items.find((team) => team.name === 'Goodstuffs') as Team;
		const upload = (cookie: string, body: Record<string, unknown>) =>
			request(server)
				.post(`/api/v1/teams/${goodstuffs.id}/pokepaste`)
				.set('Cookie', cookie)
				.send(body);

		const open = await upload(ash, { sheet: 'open', author: 'ash' });
		expect(open.status).toBe(200);
		expect(open.body).toEqual({ url: UPLOADED_PASTE });
		const sheet = pasteUploader.mock.calls.at(-1)?.[0];
		expect(sheet).toMatchObject({
			title: 'Goodstuffs (OTS)',
			author: 'ash',
			notes: `Format: ${FORMAT}`,
		});
		expect(sheet?.paste).toContain('Rillaboom @ Sitrus Berry');
		expect(sheet?.paste).toContain('Adamant Nature');
		expect(sheet?.paste).not.toContain('EVs:');
		const unchanged = await request(server)
			.get(`/api/v1/teams/${goodstuffs.id}`)
			.set('Cookie', ash);
		expect((unchanged.body as Team).pasteUrl).toBeNull();

		const closed = await upload(ash, { sheet: 'closed', title: 'Goodstuffs v2' });
		expect(closed.status).toBe(200);
		expect(pasteUploader.mock.calls.at(-1)?.[0]).toMatchObject({
			title: 'Goodstuffs v2',
			paste: expect.stringContaining('EVs: 32 HP / 32 Atk / 2 Spe') as string,
		});
		const linked = await request(server).get(`/api/v1/teams/${goodstuffs.id}`).set('Cookie', ash);
		expect((linked.body as Team).pasteUrl).toBe(UPLOADED_PASTE);

		pasteUploader.mockRejectedValueOnce(new HttpError('https://pokepast.es/create', 500));
		const down = await upload(ash, { sheet: 'open' });
		expect(down.status).toBe(502);
		expect(errorOf(down).code).toBe('UPSTREAM_UNAVAILABLE');
		const unknownSheet = await upload(ash, { sheet: 'half' });
		expect(unknownSheet.status).toBe(400);
		const foreign = await upload(gary, { sheet: 'closed' });
		expect(foreign.status).toBe(404);
		expect(errorOf(foreign).code).toBe('TEAM_NOT_FOUND');
	});

	it('reads a team’s six again from a link or text, and tells when it changed since its paste', async () => {
		const link = `https://pokepast.es/${SUN_PASTE_ID}`;
		const imported = await importTeam(ash, { name: 'Relinked', formatId: FORMAT, pasteUrl: link });
		const team = imported.body as Team;
		expect(team).toMatchObject({ pasteUrl: link, pasteChanged: false });
		expect(team.pasteText).toContain('Torkoal @ Sitrus Berry');
		const edited = await request(server)
			.patch(`/api/v1/teams/${team.id}/members/1`)
			.set('Cookie', ash)
			.send({ nature: 'Quiet' });
		expect((edited.body as Team).pasteChanged).toBe(true);

		const replace = (cookie: string, body: Record<string, unknown>) =>
			request(server).put(`/api/v1/teams/${team.id}/paste`).set('Cookie', cookie).send(body);
		const speciesOf = (body: unknown) => (body as Team).members.map((member) => member.species.id);

		const fromText = await replace(ash, { pasteText: paste('Incineroar', 'Rillaboom') });
		expect(fromText.status).toBe(200);
		expect(fromText.body).toMatchObject({ name: 'Relinked', pasteUrl: link, pasteChanged: true });
		expect(speciesOf(fromText.body)).toEqual(['incineroar', 'rillaboom']);
		const fromLink = await replace(ash, { pasteUrl: link });
		expect(fromLink.status).toBe(200);
		expect(fromLink.body).toMatchObject({ pasteUrl: link, pasteChanged: false });
		expect(speciesOf(fromLink.body)).toEqual(['torkoal', 'lilligant']);

		const both = await replace(ash, { pasteUrl: link, pasteText: paste('Torkoal') });
		expect(both.status).toBe(400);
		const clause = await replace(ash, {
			pasteText: paste('Ogerpon-Wellspring', 'Ogerpon-Hearthflame'),
		});
		expect(errorOf(clause).code).toBe('SPECIES_CLAUSE');
		const missing = await replace(ash, { pasteUrl: 'https://pokepast.es/00000000000000bb' });
		expect(errorOf(missing).code).toBe('PASTE_NOT_FOUND');
		const kept = await request(server).get(`/api/v1/teams/${team.id}`).set('Cookie', ash);
		expect(speciesOf(kept.body)).toEqual(['torkoal', 'lilligant']);
		const foreign = await replace(gary, { pasteText: paste('Torkoal') });
		expect(foreign.status).toBe(404);
	});
});
