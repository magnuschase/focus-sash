import type { Server } from 'node:http';
import type { DexSyncResult, Format, SpeciesPage } from '@focus-sash/contracts';
import type { IItemRecord, ISpeciesRecord } from '@focus-sash/integrations';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ITEMS_SOURCE, SPECIES_SOURCE } from '../src/modules/dex/dex.tokens';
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
	isNonstandard: null,
	...extra,
});

// Stands in for Showdown's pokedex so the test never touches the network.
const SPECIES: ISpeciesRecord[] = [
	record('testmon', 'Testmon', 900),
	record('protestmon', 'Protestmon', 10),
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
		isNonstandard: null,
	},
	{
		id: 'charizarditex',
		num: 660,
		name: 'Charizardite X',
		spriteNum: 585,
		megaEvolvesTo: 'Charizard-Mega-X',
		isNonstandard: 'Past',
	},
];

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
					.useValue(() => Promise.resolve(ITEMS)),
		});
		server = app.getHttpServer();
		userCookie = await signUp(server, 'trainer@example.com');
		adminCookie = await signUp(server, 'professor@example.com');
		await promoteToAdmin(app, 'professor@example.com');
	});

	afterAll(async () => {
		await app?.close();
	});

	it('lists one format per regulation, with its Showdown ladders', async () => {
		const response = await request(server).get('/api/v1/formats').set('Cookie', userCookie);

		expect(response.status).toBe(200);
		const formats = response.body as Format[];
		expect(formats.map((format) => format.regulation).sort()).toEqual(['M-B', 'M-C']);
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
		expect(second.body as DexSyncResult).toMatchObject({ species: 3, items: 2 });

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
});
