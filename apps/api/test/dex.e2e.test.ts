import type { Server } from 'node:http';
import type {
	DexSyncResult,
	Format,
	ItemPage,
	MovePage,
	Species,
	SpeciesPage,
} from '@focus-sash/contracts';
import type { IItemRecord, IMoveRecord, ISpeciesRecord } from '@focus-sash/integrations';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ITEMS_SOURCE, MOVES_SOURCE, SPECIES_SOURCE } from '../src/modules/dex/dex.tokens';
import { errorOf } from './apiError';
import { promoteToAdmin, signUp } from './auth';
import { createTestApp } from './createTestApp';

const record = (id: string, name: string, num: number, extra: Partial<ISpeciesRecord> = {}) => ({
	id,
	num,
	name,
	baseSpecies: name,
	forme: null,
	types: ['Normal'],
	spriteId: id,
	isMega: false,
	sameAs: id,
	outOfBattle: null,
	isCosmetic: false,
	abilities: [],
	isNonstandard: null,
	...extra,
});

// Stands in for Showdown's pokedex so the test never touches the network.
const SPECIES: ISpeciesRecord[] = [
	record('testmon', 'Testmon', 900, { abilities: ['Intimidate', 'Pressure'] }),
	record('protestmon', 'Protestmon', 10),
	// A form that only looks different: imports know it, search leaves it out.
	record('testmonpolar', 'Testmon-Polar', 900, {
		baseSpecies: 'Testmon',
		forme: 'Polar',
		sameAs: 'testmon',
		isCosmetic: true,
	}),
	record('charizardmegax', 'Charizard-Mega-X', 6, {
		baseSpecies: 'Charizard',
		forme: 'Mega-X',
		spriteId: 'charizard-megax',
		isMega: true,
	}),
];

// Stands in for Showdown's items.js.
const ITEMS: IItemRecord[] = [
	{
		id: 'sitrusberry',
		num: 158,
		name: 'Sitrus Berry',
		spriteNum: 448,
		megaEvolvesTo: null,
		champions: true,
		isNonstandard: null,
	},
	{
		id: 'choiceband',
		num: 220,
		name: 'Choice Band',
		spriteNum: 68,
		megaEvolvesTo: null,
		champions: false,
		isNonstandard: null,
	},
	{
		id: 'charizarditex',
		num: 660,
		name: 'Charizardite X',
		spriteNum: 585,
		megaEvolvesTo: 'Charizard-Mega-X',
		champions: true,
		isNonstandard: 'Past',
	},
];

// Stands in for Showdown's moves.json.
const MOVES: IMoveRecord[] = [
	['fakeout', 'Fake Out', 'Normal', 'Physical'],
	['protect', 'Protect', 'Normal', 'Status'],
	['tailwind', 'Tailwind', 'Flying', 'Status'],
].map(([id = '', name = '', type = '', category = ''], index) => ({
	id,
	num: index + 1,
	name,
	type,
	category,
	isNonstandard: null,
}));

describe('dex (integration)', () => {
	let app: NestExpressApplication;
	let server: Server;
	let userCookie: string;
	let adminCookie: string;

	beforeAll(async () => {
		app = await createTestApp({
			override: (builder) =>
				builder
					.overrideProvider(SPECIES_SOURCE)
					.useValue(() => Promise.resolve(SPECIES))
					.overrideProvider(ITEMS_SOURCE)
					.useValue(() => Promise.resolve(ITEMS))
					.overrideProvider(MOVES_SOURCE)
					.useValue(() => Promise.resolve(MOVES)),
		});
		server = app.getHttpServer();
		userCookie = await signUp(server, 'trainer@example.com');
		adminCookie = await signUp(server, 'professor@example.com');
		await promoteToAdmin(app, 'professor@example.com');
	});

	afterAll(async () => {
		await app?.close();
	});

	it('lists one format per regulation, newest first, with its Showdown ladders', async () => {
		const response = await request(server).get('/api/v1/formats').set('Cookie', userCookie);

		expect(response.status).toBe(200);
		const formats = response.body as Format[];
		expect(formats.map((format) => format.regulation)).toEqual(['M-D', 'M-C', 'M-B']);
		expect(formats.find((format) => format.regulation === 'M-D')).toMatchObject({
			id: 'gen9championsvgc2026regmd',
			name: '[Gen 9 Champions] VGC 2026 Reg M-D',
			showdownIds: ['gen9championsvgc2026regmd', 'gen9championsvgc2026regmdbo3'],
			isActive: true,
		});
		expect(formats.find((format) => format.regulation === 'M-C')).toMatchObject({
			id: 'gen9championsvgc2026regmc',
			showdownIds: ['gen9championsvgc2026regmc', 'gen9championsvgc2026regmcbo3'],
		});
	});

	it('lets only admins sync the dex, idempotently', async () => {
		const forbidden = await request(server)
			.post('/api/v1/admin/dex/sync')
			.set('Cookie', userCookie);
		expect(forbidden.status).toBe(403);

		const first = await request(server).post('/api/v1/admin/dex/sync').set('Cookie', adminCookie);
		const second = await request(server).post('/api/v1/admin/dex/sync').set('Cookie', adminCookie);
		expect(first.status).toBe(200);
		expect(second.body as DexSyncResult).toMatchObject({ species: 4, items: 3, moves: 3 });

		const all = await request(server).get('/api/v1/species').set('Cookie', userCookie);
		expect((all.body as SpeciesPage).total).toBe(3);
	});

	it('searches species with names starting with the query first', async () => {
		const response = await request(server)
			.get('/api/v1/species?q=test&pageSize=10')
			.set('Cookie', userCookie);

		expect(response.status).toBe(200);
		const page = response.body as SpeciesPage;
		// Testmon (prefix match, #900) ranks above Protestmon (substring match, #10).
		expect(page.items.map((item) => item.name)).toEqual(['Testmon', 'Protestmon']);
		expect(page.total).toBe(2);
	});

	it('returns sprite ids and the mega flag, and validates the query', async () => {
		const mega = await request(server).get('/api/v1/species?q=mega-x').set('Cookie', userCookie);
		expect((mega.body as SpeciesPage).items[0]).toMatchObject({
			spriteId: 'charizard-megax',
			isMega: true,
			forme: 'Mega-X',
		});

		const invalid = await request(server)
			.get('/api/v1/species?pageSize=0')
			.set('Cookie', userCookie);
		expect(invalid.status).toBe(400);
		expect(errorOf(invalid).details).toEqual([
			expect.objectContaining({ location: 'query', field: 'pageSize' }),
		]);
	});

	it('finds one species with its abilities, and items and moves by name', async () => {
		const get = (url: string) => request(server).get(`/api/v1${url}`).set('Cookie', userCookie);

		expect(((await get('/species/testmon')).body as Species).abilities).toEqual([
			'Intimidate',
			'Pressure',
		]);
		const missing = await get('/species/missingno');
		expect(missing.status).toBe(404);
		expect(errorOf(missing).code).toBe('SPECIES_NOT_FOUND');

		const stones = (await get('/items?megaStone=true')).body as ItemPage;
		expect(stones.items).toEqual([
			{
				id: 'charizarditex',
				name: 'Charizardite X',
				spriteNum: 585,
				megaEvolvesTo: 'Charizard-Mega-X',
			},
		]);
		expect(((await get('/items?q=sitrus')).body as ItemPage).items.map((i) => i.name)).toEqual([
			'Sitrus Berry',
		]);
		// Pokémon Champions has no Choice Band.
		expect(
			((await get('/items?champions=true')).body as ItemPage).items.map((i) => i.name)
		).toEqual(['Charizardite X', 'Sitrus Berry']);
		// "Tailwind" starts with "t"; "Protect" merely contains it, so it comes second.
		expect(((await get('/moves?q=t')).body as MovePage).items.map((m) => m.name)).toEqual([
			'Tailwind',
			'Fake Out',
			'Protect',
		]);
	});
});
