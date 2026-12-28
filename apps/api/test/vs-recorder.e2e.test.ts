import type { Server } from 'node:http';
import {
	VsRecorderExportSchema,
	type PlannedOpponentPage,
	type PlayerAlias,
	type VsRecorderExportInput,
	type VsRecorderImport,
} from '@focus-sash/contracts';
import { importJobs, type Database } from '@focus-sash/db';
import { HttpError, type Pokepaste } from '@focus-sash/integrations';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { eq } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DATABASE } from '../src/database/database.tokens';
import { JOB_PUBLISHER } from '../src/messaging/messaging.tokens';
import { PASTE_SOURCE } from '../src/modules/teams/teams.tokens';
import { MAX_PLANS_PER_IMPORT } from '../src/modules/vs-recorder/vs-recorder.service';
import { VS_RECORDER_SOURCE } from '../src/modules/vs-recorder/vs-recorder.tokens';
import type { IVsRecorderSource } from '../src/modules/vs-recorder/VsRecorderSource.interface';
import { errorOf } from './apiError';
import { signUp } from './auth';
import { createTestApp } from './createTestApp';
import type { FakeJobPublisher } from './fakeJobPublisher';
import { seedSpecies } from './seedSpecies';

const FORMAT = 'gen9championsvgc2026regmc';
const TEAM_PASTE = '00000000000000aa';
const SUN_PASTE = '00000000000000bb';
const CODE = 'K7M2QX';
const R = 'https://replay.pokemonshowdown.com/gen9championsvgc2026regmc';
const TEAM = ['Garchomp', 'Kingambit', 'Sneasler', 'Amoonguss', 'Basculegion', 'Gholdengo'];

const paste = (...species: string[]) =>
	species.map((name) => `${name}\nAbility: Intimidate\n- Protect\n`).join('\n');
const pastes: Record<string, Pokepaste> = {
	[TEAM_PASTE]: { title: '', author: '', notes: '', paste: paste(...TEAM) },
	[SUN_PASTE]: {
		title: 'Sun by Wolfe',
		author: '',
		notes: '',
		paste: paste('Charizard', 'Torkoal'),
	},
};
const pasteSource = (id: string) =>
	pastes[id]
		? Promise.resolve(pastes[id])
		: Promise.reject(new HttpError(`https://pokepast.es/${id}/json`, 404));

/** A team shared on VS Recorder: a Bo3 set with notes, and two opponent plans. */
const shared: VsRecorderExportInput = {
	version: '1.0',
	exportedAt: '2026-11-01T10:00:00.123456',
	team: {
		name: 'Sand from VS Recorder',
		pokepaste: `https://pokepast.es/${TEAM_PASTE}`,
		regulation: 'VGC 2026 Regulation M-C',
		showdownUsernames: ['Trainer Red'],
		teamMembers: [],
	},
	replays: [1, 2].map((game) => ({
		url: `${R}-${game}`,
		battleLog: '|j|☆Trainer Red',
		opponent: 'Trainer Blue',
		result: game === 1 ? 'loss' : 'win',
		gameNumber: game,
		date: '2026-11-01T10:00:00',
		notes: game === 1 ? 'Lost the lead' : '',
	})),
	matches: [
		{
			opponent: 'Trainer Blue',
			notes: 'Watch TR',
			tags: ['Trick Room'],
			replayUrls: [`${R}-1`, `${R}-2`],
		},
	],
	opponentPlans: [
		{
			pokepaste: `https://pokepast.es/${SUN_PASTE}`,
			notes: 'Torkoal sets sun',
			compositions: [
				{ lead1: 'Sneasler', lead2: 'Garchomp', back1: 'Kingambit', back2: '', notes: 'Fake Out' },
				{ lead1: 'Incineroar', lead2: 'Garchomp', back1: null, back2: null, notes: null },
			],
		},
		{ pokepaste: null, notes: 'Only notes', compositions: [] },
	],
};
const vsRecorder: IVsRecorderSource = {
	exportByCode: (code) =>
		code.toUpperCase() === CODE
			? Promise.resolve(VsRecorderExportSchema.parse(shared))
			: Promise.reject(new HttpError(`https://api.vsrecorder.app/api/export/${code}`, 400)),
};

describe('VS Recorder import (integration)', () => {
	let app: NestExpressApplication;
	let server: Server;
	let publisher: FakeJobPublisher;
	let red: string;

	const importTeam = (body: object) =>
		request(server).post('/api/v1/vs-recorder/imports').set('Cookie', red).send(body);

	beforeAll(async () => {
		app = await createTestApp({
			override: (builder) =>
				builder
					.overrideProvider(VS_RECORDER_SOURCE)
					.useValue(vsRecorder)
					.overrideProvider(PASTE_SOURCE)
					.useValue(pasteSource),
		});
		server = app.getHttpServer();
		publisher = app.get<FakeJobPublisher>(JOB_PUBLISHER);
		await seedSpecies(
			app,
			[...TEAM, 'Charizard', 'Torkoal'].map((name, index): [string, string, number] => [
				name.toLowerCase(),
				name,
				index + 1,
			])
		);
		red = await signUp(server, 'red@example.com');
	});

	afterAll(async () => {
		await app?.close();
	});

	it('imports a shared team: its paste, names, opponent plans and replays with their notes', async () => {
		const imported = await importTeam({ code: CODE.toLowerCase() });
		expect(imported.status).toBe(201);
		const body = imported.body as VsRecorderImport;
		expect(body).toMatchObject({ team: { name: 'Sand from VS Recorder' }, plannedOpponents: 1 });
		expect(body.warnings).toEqual([
			'Sun by Wolfe: 1 plan uses Pokémon outside your team, left out',
			'Opponent plan 2 has no pokepaste: left out',
		]);
		expect(body.job).toMatchObject({ kind: 'SHOWDOWN_REPLAYS', teamId: body.team.id, total: 2 });
		expect(publisher.publish).toHaveBeenCalled();
		const [job] = await app
			.get<Database>(DATABASE)
			.select({ payload: importJobs.payload })
			.from(importJobs)
			.where(eq(importJobs.id, body.job?.id ?? ''));
		expect(job?.payload).toEqual({
			notes: {
				games: { [`${R}-1`]: 'Lost the lead' },
				sets: [{ urls: [`${R}-1`, `${R}-2`], notes: 'Watch TR', tags: ['Trick Room'] }],
			},
		});

		const aliases = (await request(server).get('/api/v1/me/aliases').set('Cookie', red))
			.body as PlayerAlias[];
		expect(aliases.map((alias) => [alias.platform, alias.handle])).toEqual([
			['SHOWDOWN', 'Trainer Red'],
		]);
		const planner = (
			await request(server)
				.get(`/api/v1/planned-opponents?teamId=${body.team.id}`)
				.set('Cookie', red)
		).body as PlannedOpponentPage;
		expect(planner.items.map((item) => [item.name, item.pasteUrl, item.plans.length])).toEqual([
			['Sun by Wolfe', `https://pokepast.es/${SUN_PASTE}`, 1],
		]);
	});

	it('imports into a chosen team, and says why it cannot import', async () => {
		const first = (await importTeam({ code: CODE })).body as VsRecorderImport;
		const into = await importTeam({ export: shared, teamId: first.team.id });
		expect(into.status).toBe(201);
		expect((into.body as VsRecorderImport).team.id).toBe(first.team.id);

		expect(errorOf(await importTeam({ code: 'AAAAAA' })).code).toBe('VS_RECORDER_CODE_NOT_FOUND');
		const noPaste = { ...shared, team: { ...shared.team, pokepaste: null } };
		expect(errorOf(await importTeam({ export: noPaste })).code).toBe('NO_TEAM_PASTE');
		const oldRegulation = {
			...shared,
			team: { ...shared.team, regulation: 'VGC 2025 Regulation H' },
		};
		expect(errorOf(await importTeam({ export: oldRegulation })).code).toBe('UNSUPPORTED_FORMAT');
		const picked = await importTeam({ export: oldRegulation, formatId: FORMAT });
		expect(picked.status).toBe(201);
		expect(errorOf(await importTeam({ code: CODE, export: shared })).code).toBe('VALIDATION_ERROR');
	});

	it('adds a limited number of opponent plans at once', async () => {
		const plan = { pokepaste: null, notes: '', compositions: [] };
		const many = (count: number) => ({
			...shared,
			opponentPlans: Array.from({ length: count }, () => plan),
		});
		const imported = await importTeam({ export: many(MAX_PLANS_PER_IMPORT + 2) });
		expect(imported.status).toBe(201);
		const { warnings } = imported.body as VsRecorderImport;
		expect(warnings).toHaveLength(MAX_PLANS_PER_IMPORT + 1);
		expect(warnings[0]).toBe('Only the first 50 opponent plans are imported at once: 2 left out');

		expect(errorOf(await importTeam({ export: many(501) })).code).toBe('VALIDATION_ERROR');
	});
});
