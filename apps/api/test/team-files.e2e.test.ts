import type { Server } from 'node:http';
import {
	TeamFileSchema,
	type ArchetypePage,
	type MatchPage,
	type PlannedOpponentPage,
	type PlayerAlias,
	type Team,
	type TeamFileImport,
	type TeamFileInput,
} from '@focus-sash/contracts';
import { importJobs, type Database } from '@focus-sash/db';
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
const REG_MB = 'gen9championsvgc2026regmb';
const REG_MD = 'gen9championsvgc2026regmd';
const TEAM = ['Garchomp', 'Kingambit', 'Sneasler', 'Amoonguss', 'Basculegion', 'Gholdengo'];
const OPPONENTS = ['Charizard', 'Torkoal', 'Venusaur', 'Incineroar'];
const SUNDAY = 'aaaaaaaaaaaaaaaaaaaaaaaa';
const REGIONAL = '1000080';
const REPLAY = 'https://replay.pokemonshowdown.com/gen9championsvgc2026regmc-1';

const pasteText = TEAM.map((name) => `${name}\nAbility: Intimidate\n- Protect\n`).join('\n');
const pick = (speciesId: string, megaEvolved = false) => ({
	speciesId,
	megaEvolved,
	megaTurn: megaEvolved ? 2 : null,
});
const set = (speciesId: string, item: string | null = null) => ({
	speciesId,
	item,
	ability: null,
	nature: null,
	// One Pokémon with Stat Points, to see them come back.
	evs: speciesId === 'charizard' ? { hp: 32 } : null,
	moves: [],
});

/** A team with a match of every source, a tournament, an archetype and a planned opponent. */
const file: TeamFileInput = {
	kind: 'focus-sash.team',
	version: 1,
	exportedAt: '2026-11-05T12:00:00.000Z',
	team: {
		name: 'Sand',
		formatId: FORMAT,
		pasteUrl: 'https://pokepast.es/00000000000000aa',
		pasteText,
	},
	aliases: [
		{ platform: 'SHOWDOWN', handle: 'Trainer Red' },
		{ platform: 'LIMITLESS', handle: 'redvgc' },
	],
	archetypes: [
		{
			name: 'Sun',
			description: 'Torkoal or Charizard setting sun',
			color: 'AMBER',
			tagThreshold: 2,
			groups: [{ speciesIds: ['charizard', 'torkoal'], weight: 2, required: true }],
		},
	],
	tournaments: [
		{
			source: 'POKEDATA',
			externalId: REGIONAL,
			name: '2027 Test Regional',
			startsAt: '2026-10-31T12:00:00.000Z',
			players: 758,
			organizer: null,
			phases: [],
			finishedAt: null,
			entry: {
				player: 'Red Oak [PL]',
				playerName: 'Red Oak',
				placing: 9,
				wins: 8,
				losses: 4,
				ties: 0,
				droppedRound: null,
			},
		},
		{
			source: 'LIMITLESS',
			externalId: SUNDAY,
			name: 'Sunday Cup',
			startsAt: '2026-11-01T09:00:00.000Z',
			players: 32,
			organizer: null,
			phases: [{ phase: 1, type: 'SWISS', rounds: 5, mode: 'BO3' }],
			finishedAt: '2026-11-01T18:00:00.000Z',
			entry: {
				player: 'redvgc',
				playerName: 'Red',
				placing: 4,
				wins: 4,
				losses: 1,
				ties: 0,
				droppedRound: null,
			},
		},
	],
	matches: [
		{
			ref: 'manual-1',
			source: 'CHAMPIONS_MANUAL',
			opponentName: 'Wolfe',
			roundLabel: 'Worlds Day 1 R3',
			bestOf: 3,
			playedAt: '2026-11-02T10:00:00.000Z',
			notes: 'Close set',
			filedByUser: false,
			opponentTeam: [set('charizard', 'Charizardite Y'), set('torkoal'), set('venusaur')],
			games: [
				{
					gameNumber: 1,
					result: 'WIN',
					playedAt: '2026-11-02T10:05:00.000Z',
					notes: 'Led Sneasler Garchomp',
					replayUrl: null,
					// Game 2 has none, as in files written before games had videos.
					videoUrl: 'https://youtu.be/abc123?t=754',
					reviewedAt: '2026-11-03T08:00:00.000Z',
					picks: [pick('sneasler'), pick('garchomp'), pick('kingambit'), pick('gholdengo')],
					opponentPicks: [pick('charizard', true), pick('torkoal')],
				},
				{
					gameNumber: 2,
					result: 'WIN',
					playedAt: null,
					notes: '',
					replayUrl: null,
					picks: [],
					opponentPicks: [],
				},
			],
			tags: [
				{ name: 'Sun', hidden: false },
				{ name: 'Balance', hidden: true },
			],
			tournament: null,
		},
		{
			ref: 'limitless-r1',
			source: 'LIMITLESS',
			opponentName: 'Blue',
			roundLabel: 'Sunday Cup · Swiss R1',
			bestOf: 1,
			playedAt: '2026-11-01T09:01:00.000Z',
			notes: '',
			filedByUser: false,
			opponentTeam: [set('incineroar', 'Sitrus Berry')],
			games: [
				{
					gameNumber: 1,
					result: 'LOSS',
					playedAt: null,
					notes: '',
					replayUrl: null,
					picks: [],
					opponentPicks: [],
				},
			],
			tags: [],
			tournament: { externalId: SUNDAY, roundKey: 'R1' },
		},
		{
			ref: 'pokedata-r1',
			source: 'POKEDATA',
			opponentName: 'Gold',
			roundLabel: '2027 Test Regional · R1',
			bestOf: 3,
			playedAt: '2026-10-31T12:00:00.000Z',
			notes: '',
			filedByUser: false,
			opponentTeam: [],
			// An official round says who won, not how its games went.
			games: [
				{
					gameNumber: 1,
					result: null,
					playedAt: null,
					notes: '',
					replayUrl: null,
					picks: [],
					opponentPicks: [],
				},
			],
			tags: [],
			tournament: { externalId: REGIONAL, roundKey: '1' },
			sourceState: {
				opponentName: 'Gold',
				roundLabel: '2027 Test Regional · R1',
				bestOf: 3,
				result: 'WIN',
				games: [null],
				opponentTeam: [],
			},
		},
		{
			ref: 'showdown-1',
			source: 'SHOWDOWN',
			opponentName: 'Trainer Blue / Gary [US]',
			roundLabel: null,
			bestOf: 1,
			playedAt: '2026-11-03T10:00:00.000Z',
			notes: 'Laddering',
			filedByUser: true,
			opponentTeam: [],
			games: [
				{
					gameNumber: 1,
					result: 'WIN',
					playedAt: null,
					notes: 'Won with Kingambit',
					replayUrl: REPLAY,
					picks: [],
					opponentPicks: [],
				},
			],
			tags: [{ name: 'Sun', hidden: false }],
			tournament: null,
		},
	],
	plannedOpponents: [
		{
			name: "Wolfe's Sun",
			notes: 'From Worlds',
			source: 'FROM_MATCH',
			pasteUrl: null,
			sourceMatchRef: 'manual-1',
			opponentTeam: [set('charizard', 'Charizardite Y'), set('torkoal')],
			plans: [
				{
					leads: ['sneasler', 'garchomp'],
					back: ['kingambit'],
					notes: 'Fake Out',
					links: [{ url: 'https://youtu.be/abc123?t=754', note: 'from Worlds' }],
				},
			],
			// Sun taken off the six that fits it, and a tag no archetype has yet.
			tags: [
				{ name: 'Sun', hidden: true },
				{ name: 'Mega Charizard', hidden: false },
			],
		},
		{
			name: 'Blue on ladder',
			notes: '',
			source: 'FROM_MATCH',
			pasteUrl: null,
			sourceMatchRef: 'showdown-1',
			opponentTeam: [set('incineroar')],
			plans: [],
		},
	],
};

describe('team files (integration)', () => {
	let app: NestExpressApplication;
	let server: Server;
	let red: string;
	let imported: TeamFileImport;

	const importFile = (body: object) =>
		request(server).post('/api/v1/team-files').set('Cookie', red).send(body);

	beforeAll(async () => {
		app = await createTestApp();
		server = app.getHttpServer();
		await seedSpecies(
			app,
			[...TEAM, ...OPPONENTS].map((name, index): [string, string, number] => [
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

	it('imports everything a team file holds into a new team, and exports it back', async () => {
		const response = await importFile({ file });
		expect(response.status).toBe(201);
		imported = response.body as TeamFileImport;
		expect(imported).toMatchObject({
			team: { name: 'Sand' },
			matches: 3,
			skippedMatches: 0,
			archetypes: 1,
			plannedOpponents: 2,
			warnings: [],
		});
		const planner = (
			await request(server)
				.get(`/api/v1/planned-opponents?teamId=${imported.team.id}`)
				.set('Cookie', red)
		).body as PlannedOpponentPage;
		const fromLadder = planner.items.find((item) => item.name === 'Blue on ladder');
		// The match played on Showdown comes again from its replay, as the file has it.
		expect(imported.job).toMatchObject({ kind: 'SHOWDOWN_REPLAYS', total: 1 });
		const [job] = await app
			.get<Database>(DATABASE)
			.select({ payload: importJobs.payload })
			.from(importJobs)
			.where(eq(importJobs.id, imported.job?.id ?? ''));
		expect(job?.payload).toEqual({
			notes: {
				games: { [REPLAY]: 'Won with Kingambit' },
				sets: [
					{
						urls: [REPLAY],
						notes: 'Laddering',
						tags: ['Sun'],
						hiddenTags: [],
						roundLabel: null,
						opponentTeam: [],
						match: {
							opponentName: 'Trainer Blue / Gary [US]',
							bestOf: 1,
							playedAt: '2026-11-03T10:00:00.000Z',
							filedByUser: true,
							games: [
								{
									url: REPLAY,
									gameNumber: 1,
									result: 'WIN',
									playedAt: null,
									notes: 'Won with Kingambit',
									videoUrl: null,
									reviewedAt: null,
									picks: [],
									opponentPicks: [],
								},
							],
							plannedOpponentIds: [fromLadder?.id],
						},
					},
				],
			},
		});
		const aliases = (await request(server).get('/api/v1/me/aliases').set('Cookie', red))
			.body as PlayerAlias[];
		expect(aliases.map((alias) => [alias.platform, alias.handle])).toEqual([
			['SHOWDOWN', 'Trainer Red'],
			['LIMITLESS', 'redvgc'],
		]);

		const exported = TeamFileSchema.parse(
			(await request(server).get(`/api/v1/team-files/${imported.team.id}`).set('Cookie', red)).body
		);
		expect(exported.team.pasteUrl).toBe(file.team.pasteUrl);
		const [pokedata, limitless, manual] = exported.matches;
		expect(manual).toMatchObject({
			source: 'CHAMPIONS_MANUAL',
			roundLabel: 'Worlds Day 1 R3',
			notes: 'Close set',
			tags: [
				{ name: 'Balance', hidden: true },
				{ name: 'Sun', hidden: false },
			],
		});
		expect(
			manual?.games.map((game) => [game.result, game.playedAt, game.notes, game.videoUrl])
		).toEqual([
			['WIN', '2026-11-02T10:05:00.000Z', 'Led Sneasler Garchomp', 'https://youtu.be/abc123?t=754'],
			['WIN', null, '', null],
		]);
		expect(manual?.games.map((game) => game.reviewedAt)).toEqual([
			'2026-11-03T08:00:00.000Z',
			null,
		]);
		expect(manual?.games[0]?.opponentPicks[0]).toEqual(pick('charizard', true));
		expect(manual?.opponentTeam[0]).toEqual(set('charizard', 'Charizardite Y'));
		expect(limitless).toMatchObject({
			source: 'LIMITLESS',
			tournament: { externalId: SUNDAY, roundKey: 'R1' },
		});
		const official = file.matches.find((match) => match.ref === 'pokedata-r1');
		expect(pokedata).toMatchObject({
			tournament: official?.tournament,
			sourceState: official?.sourceState,
		});
		const page = (
			await request(server).get(`/api/v1/matches?teamId=${imported.team.id}`).set('Cookie', red)
		).body as MatchPage;
		expect(page.items.map((match) => [match.opponentName, match.result])).toContainEqual([
			'Gold',
			'WIN',
		]);
		expect(exported.tournaments.find(({ source }) => source === 'LIMITLESS')).toMatchObject({
			name: 'Sunday Cup',
			entry: { placing: 4 },
		});
		expect(exported.tournaments.find(({ source }) => source === 'POKEDATA')).toMatchObject({
			externalId: REGIONAL,
			name: '2027 Test Regional',
			entry: { player: 'Red Oak [PL]', placing: 9 },
		});
		// The file does not say which formats Sun applies to, as those written before it could: every one.
		expect(
			exported.archetypes.map(({ name, color, formatIds, groups }) => [
				name,
				color,
				formatIds,
				groups,
			])
		).toEqual(expect.arrayContaining([['Sun', 'AMBER', [], file.archetypes[0]?.groups]]));
		expect(exported.plannedOpponents).toEqual([
			expect.objectContaining({
				name: "Wolfe's Sun",
				// A file written before planned teams had colours has none.
				color: null,
				source: 'FROM_MATCH',
				sourceMatchRef: manual?.ref,
				plans: [
					{
						leads: ['sneasler', 'garchomp'],
						back: ['kingambit'],
						notes: 'Fake Out',
						links: [{ url: 'https://youtu.be/abc123?t=754', note: 'from Worlds' }],
					},
				],
				tags: [
					{ name: 'Mega Charizard', hidden: false },
					{ name: 'Sun', hidden: true },
				],
			}),
			expect.objectContaining({ name: 'Blue on ladder', source: 'FROM_MATCH' }),
		]);
		expect(planner.items[0]?.archetypes.map(({ name, assignedBy }) => [name, assignedBy])).toEqual([
			['Mega Charizard', 'USER'],
		]);
	});

	it('leaves out what the team has already, and what breaks the rules', async () => {
		const again = (await importFile({ file, teamId: imported.team.id })).body as TeamFileImport;
		expect(again).toMatchObject({
			matches: 0,
			skippedMatches: 3,
			archetypes: 0,
			plannedOpponents: 0,
		});

		const broken = structuredClone(file);
		const [manual] = broken.matches;
		if (manual?.games[0]) {
			manual.opponentName = 'Silver';
			manual.games[0].picks = [pick('incineroar'), pick('garchomp')];
		}
		broken.matches = manual ? [manual] : [];
		const checked = (await importFile({ file: broken, teamId: imported.team.id }))
			.body as TeamFileImport;
		expect(checked.matches).toBe(0);
		expect(checked.warnings).toEqual([
			expect.stringMatching(/^The match against Silver on 2026-11-02 was not added: /),
		]);

		// A match played on Showdown is still added then, as its replays show it.
		const played = structuredClone(file);
		played.matches = played.matches.filter((match) => match.source === 'SHOWDOWN');
		const [ladder] = played.matches;
		if (ladder?.games[0]) {
			ladder.games[0].picks = [pick('kingambit'), pick('kingambit')];
		}
		const fallback = (await importFile({ file: played, teamId: imported.team.id }))
			.body as TeamFileImport;
		expect(fallback.job).toMatchObject({ total: 1 });
		expect(fallback.warnings).toEqual([
			'The match against Trainer Blue / Gary [US] on 2026-11-03 is added as its replays show it: Kingambit is picked twice',
		]);

		const other = (
			await request(server)
				.post('/api/v1/teams')
				.set('Cookie', red)
				.send({ formatId: 'gen9championsvgc2026regmb', pasteText })
		).body as Team;
		expect(errorOf(await importFile({ file, teamId: other.id })).code).toBe('FORMAT_MISMATCH');
		expect(errorOf(await importFile({ file: { ...file, version: 2 } })).code).toBe(
			'VALIDATION_ERROR'
		);
	});

	it('keeps what archetypes are restricted to, and the formats of the ones the user has', async () => {
		const blue = await signUp(server, 'blue@example.com');
		const formatsOf = async () =>
			(
				(await request(server).get('/api/v1/archetypes').set('Cookie', blue)).body as ArchetypePage
			).items.map(({ name, formatIds, tagThreshold }) => [name, formatIds, tagThreshold]);
		const [sun] = file.archetypes;
		const byHand = { ...sun, tagThreshold: null, groups: [] };
		const small = (archetypes: object[]) => ({
			file: {
				...file,
				aliases: [],
				tournaments: [],
				matches: [],
				plannedOpponents: [],
				archetypes,
			},
		});
		const importAs = async (body: object) =>
			(await request(server).post('/api/v1/team-files').set('Cookie', blue).send(body))
				.body as TeamFileImport;
		// Blue has a Sun of M-D's own.
		await request(server)
			.post('/api/v1/archetypes')
			.set('Cookie', blue)
			.send({ ...sun, formatIds: [REG_MD] });

		const first = await importAs(
			small([
				{ ...sun, formatIds: [FORMAT, REG_MD] },
				{ ...byHand, name: 'Rain', formatIds: [REG_MB, FORMAT] },
				// A format this app does not know, as from a newer one.
				{ ...byHand, name: 'Snow', formatIds: [FORMAT, 'gen9championsvgc2030regzz'] },
				{ ...byHand, name: 'Balance' },
			])
		);
		expect(first).toMatchObject({ archetypes: 4, warnings: [] });
		const expected = [
			['Balance', [], null],
			['Rain', [REG_MB, FORMAT], null],
			['Snow', [FORMAT], null],
			// M-D stays with the Sun it had.
			['Sun', [FORMAT], 2],
			['Sun', [REG_MD], 2],
		];
		expect((await formatsOf()).sort((a, b) => String(a).localeCompare(String(b)))).toEqual(
			expected
		);

		// What the team exports comes back the same for someone else.
		const exported = TeamFileSchema.parse(
			(await request(server).get(`/api/v1/team-files/${first.team.id}`).set('Cookie', blue)).body
		);
		expect(exported.archetypes.map(({ name, formatIds }) => [name, formatIds])).toEqual([
			['Balance', []],
			['Rain', [REG_MB, FORMAT]],
			['Snow', [FORMAT]],
			['Sun', [FORMAT]],
		]);
		const green = await signUp(server, 'green@example.com');
		const copy = (
			await request(server).post('/api/v1/team-files').set('Cookie', green).send({ file: exported })
		).body as TeamFileImport;
		const again = TeamFileSchema.parse(
			(await request(server).get(`/api/v1/team-files/${copy.team.id}`).set('Cookie', green)).body
		);
		expect(again.archetypes).toEqual(exported.archetypes);
	});
});
