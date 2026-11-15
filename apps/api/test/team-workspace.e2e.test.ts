import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { Server } from 'node:http';
import {
	TeamFileSchema,
	VsRecorderExportSchema,
	type MatchPage,
	type PlayedGamePage,
	type TeamMatchups,
	type TeamMoves,
	type TeamOverview,
	type TeamUsage,
} from '@focus-sash/contracts';
import {
	archetypes,
	gamePicks,
	games,
	matchArchetypes,
	matches,
	opponentTeamMembers,
	replays,
	tournaments,
	type Database,
} from '@focus-sash/db';
import { eq } from 'drizzle-orm';
import { toId } from '@focus-sash/integrations';
import { parseReplay } from '@focus-sash/pasrs';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DATABASE } from '../src/database/database.tokens';
import { errorOf } from './apiError';
import { signUp } from './auth';
import { createTestApp } from './createTestApp';
import { seedSpecies } from './seedSpecies';

const FORMAT = 'gen9championsvgc2026regmc';
/** "Trainer Red" (p1) loses a Bo3 set to "Trainer Blue" 1-2. */
const SET = ['bo3-game1', 'bo3-game2', 'bo3-game3'].map(
	(name) =>
		JSON.parse(readFileSync(path.join(__dirname, 'fixtures', `${name}.json`), 'utf8')) as {
			id: string;
			formatid: string;
			players: string[];
			uploadtime: number;
			log: string;
			format: string;
		}
);
const RED_PASTE = [
	['Staraptor', 'Brave Bird'],
	['Indeedee', 'Expanding Force'],
	['Garchomp', 'Stomping Tantrum'],
	['Glimmora', 'Power Gem'],
	['Charizard', 'Heat Wave'],
	['Whimsicott', 'Tailwind'],
]
	.map(([name, move]) => `${name}\n- ${move}\n- Protect\n`)
	.join('\n');

describe('team workspace over every source (integration)', () => {
	let app: NestExpressApplication;
	let server: Server;
	let red: string;
	let teamId: string;

	const get = <T>(endpoint: string, query = '') =>
		request(server)
			.get(`/api/v1/analytics/${endpoint}?teamId=${teamId}${query}`)
			.set('Cookie', red)
			.then((response) => response.body as T);
	const list = <T>(resource: 'games' | 'matches', query = '') =>
		request(server)
			.get(`/api/v1/${resource}?teamId=${teamId}${query}`)
			.set('Cookie', red)
			.then((response) => response.body as T);

	beforeAll(async () => {
		app = await createTestApp();
		server = app.getHttpServer();
		const db = app.get<Database>(DATABASE);
		await seedSpecies(
			app,
			[
				'Staraptor',
				'Indeedee',
				'Garchomp',
				'Glimmora',
				'Charizard',
				'Whimsicott',
				'Salamence',
				'Sneasler',
				'Kingambit',
				'Basculegion',
			].map((name, index): [string, string, number] => [toId(name), name, index + 1])
		);
		red = await signUp(server, 'red@example.com');
		teamId = (
			(
				await request(server)
					.post('/api/v1/teams')
					.set('Cookie', red)
					.send({ formatId: FORMAT, pasteText: RED_PASTE })
			).body as { id: string }
		).id;
		const userId = (
			(await request(server).get('/api/v1/me').set('Cookie', red)).body as {
				id: string;
			}
		).id;

		const fileMatch = async (
			source: 'SHOWDOWN' | 'CHAMPIONS_MANUAL',
			opponentName: string,
			result: 'WIN' | 'LOSS',
			opponentSix: string[]
		) => {
			const [match] = await db
				.insert(matches)
				.values({
					userId,
					teamId,
					formatId: FORMAT,
					source,
					opponentName,
					bestOf: source === 'SHOWDOWN' ? 3 : 1,
					result,
					playedAt: new Date('2026-11-01T10:00:00Z'),
				})
				.returning({ id: matches.id });
			const matchId = match?.id ?? '';
			await db
				.insert(opponentTeamMembers)
				.values(
					opponentSix.map((name, index) => ({ matchId, slot: index + 1, speciesId: toId(name) }))
				);
			return matchId;
		};
		const fileGame = async (
			matchId: string,
			gameNumber: number,
			result: 'WIN' | 'LOSS',
			self: string[],
			opponent: string[],
			{ replayId, mega }: { replayId?: string; mega?: string } = {}
		) => {
			const [game] = await db
				.insert(games)
				.values({ matchId, userId, gameNumber, result, replayId: replayId ?? null })
				.returning({ id: games.id });
			const picks = (side: 'SELF' | 'OPPONENT', names: string[]) =>
				names.map((name, index) => ({
					gameId: game?.id ?? '',
					side,
					pickOrder: index + 1,
					speciesId: toId(name),
					megaEvolved: name === mega,
				}));
			await db.insert(gamePicks).values([...picks('SELF', self), ...picks('OPPONENT', opponent)]);
		};

		// The Showdown set, as the worker files it from the replays.
		const raws = SET.map((replay) =>
			parseReplay(replay, `https://replay.pokemonshowdown.com/${replay.id}`)
		);
		await db.insert(replays).values(
			SET.map((replay, index) => ({
				id: replay.id,
				formatId: replay.formatid,
				players: replay.players,
				uploadedAt: new Date(replay.uploadtime * 1000),
				log: replay.log,
				raw: raws[index] ?? parseReplay(replay, ''),
				parserVersion: 1,
			}))
		);
		const set = await fileMatch('SHOWDOWN', 'Trainer Blue', 'LOSS', raws[0]?.team2 ?? []);
		await Promise.all(
			raws.map((raw, index) =>
				fileGame(set, index + 1, raw.winner === 1 ? 'WIN' : 'LOSS', raw.p1Used, raw.p2Used, {
					replayId: SET[index]?.id,
					mega: raw.p1Mega?.replace(/(?:-[XY])?-Mega$/, ''),
				})
			)
		);
		// A Bo1 written down by hand in Champions: no replay, so no moves.
		const notes = await fileMatch('CHAMPIONS_MANUAL', 'Rival', 'WIN', [
			'Kingambit',
			'Sneasler',
			'Salamence',
			'Basculegion',
		]);
		await fileGame(
			notes,
			1,
			'WIN',
			['Garchomp', 'Charizard', 'Whimsicott', 'Staraptor'],
			['Kingambit', 'Sneasler', 'Salamence', 'Basculegion'],
			{ mega: 'Charizard' }
		);
	});

	afterAll(async () => {
		await app?.close();
	});

	it('records games and matches from replays and manual notes alike', async () => {
		const overview = await get<TeamOverview>('overview');

		expect(overview.games).toMatchObject({ games: 4, wins: 2, losses: 2, winPct: 50 });
		expect(overview.matches).toMatchObject({ games: 2, wins: 1, losses: 1 });
		// The replays are one Bo3 set, the manual note a Bo1 game.
		expect(overview.bo3Sets.games + overview.unfinishedSets).toBe(1);
		expect(overview.bo1Games.games).toBe(1);
		expect(overview.sources).toEqual(
			expect.arrayContaining([
				{ source: 'SHOWDOWN', games: 3 },
				{ source: 'CHAMPIONS_MANUAL', games: 1 },
			])
		);

		const manualOnly = await get<TeamOverview>('overview', '&source=CHAMPIONS_MANUAL');
		expect(manualOnly.games).toMatchObject({ games: 1, wins: 1 });
	});

	it("counts the six's usage and the matchups over every game", async () => {
		const usage = await get<TeamUsage>('usage');

		expect(usage.games).toBe(4);
		expect(usage.members.map((row) => row.mon.name)).toEqual([
			'Staraptor',
			'Indeedee',
			'Garchomp',
			'Glimmora',
			'Charizard',
			'Whimsicott',
		]);
		// Each game brings four and leads with two.
		const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
		expect(sum(usage.members.map((row) => row.brought.games))).toBe(16);
		expect(sum(usage.members.map((row) => row.led.games))).toBe(8);
		expect(usage.members.find((row) => row.mon.name === 'Charizard')?.mega.games).toBe(2);
		expect(sum(usage.leadPairs.mostCommon.map((pair) => pair.games))).toBe(4);

		const matchups = await get<TeamMatchups>('matchups');
		const kingambit = matchups.table.find((row) => row.mon.speciesId === 'kingambit');
		expect(kingambit?.vs.games).toBe(4);
		expect(kingambit?.brought.games).toBeGreaterThanOrEqual(1);
		expect(kingambit?.mon.spriteId).toBe('kingambit');
	});

	it('counts moves from the replays only', async () => {
		const moves = await get<TeamMoves>('moves');

		expect(moves.replayGames).toBe(3);
		const charizard = moves.members.find((row) => row.mon.name === 'Charizard');
		expect(charizard?.moves).toContainEqual(
			expect.objectContaining({ move: 'Heat Wave', count: 3, inPaste: true })
		);
	});

	it("lists the team's matches from every source with their games", async () => {
		const page = await list<MatchPage>('matches');

		expect(page.total).toBe(2);
		const set = page.items.find((match) => match.source === 'SHOWDOWN');
		expect(set).toMatchObject({
			opponentName: 'Trainer Blue',
			bestOf: 3,
			result: 'LOSS',
			score: { wins: 1, losses: 2 },
		});
		expect(set?.games.map((game) => game.gameNumber)).toEqual([1, 2, 3]);
		expect(set?.games[0]?.replayUrl).toBe(`https://replay.pokemonshowdown.com/${SET[0]?.id}`);
		expect(set?.games[0]?.picks).toHaveLength(4);
		expect(set?.opponentSix).toContainEqual({
			speciesId: 'salamence',
			name: 'Salamence',
			spriteId: 'salamence',
		});

		const manual = await list<MatchPage>('matches', '&source=CHAMPIONS_MANUAL');
		expect(manual.items.map((match) => match.opponentName)).toEqual(['Rival']);
		const byName = await list<MatchPage>('matches', '&opponent=blue');
		expect(byName.items.map((match) => match.opponentName)).toEqual(['Trainer Blue']);
		const won = await list<MatchPage>('matches', '&result=WIN');
		expect(won.items.map((match) => match.opponentName)).toEqual(['Rival']);
	});

	it("lists the team's games, filtered by result and the opponent's Pokémon", async () => {
		const page = await list<PlayedGamePage>('games', '&pageSize=2');

		expect(page).toMatchObject({ total: 4, page: 1, pageSize: 2 });
		expect(page.items).toHaveLength(2);

		const losses = await list<PlayedGamePage>('games', '&result=LOSS');
		expect(losses.items.map((game) => [game.opponentName, game.gameNumber])).toEqual([
			['Trainer Blue', 3],
			['Trainer Blue', 1],
		]);
		const withMega = losses.items.find((game) => game.gameNumber === 1);
		expect(withMega?.picks.every((pick) => typeof pick.megaEvolved === 'boolean')).toBe(true);

		const versusKingambit = await list<PlayedGamePage>('games', '&opponentSpecies=kingambit');
		expect(versusKingambit.total).toBe(4);
		const manual = versusKingambit.items.find((game) => game.source === 'CHAMPIONS_MANUAL');
		expect(manual).toMatchObject({ replayUrl: null, elo: null, result: 'WIN' });
		expect(manual?.picks.find((pick) => pick.megaEvolved)?.speciesId).toBe('charizard');
	});

	it('finds the games that used moves not in the paste, or one move', async () => {
		const offPaste = await list<PlayedGamePage>('games', '&offPaste=true');
		// Game 3 used only paste moves; the manual game has no replay to tell.
		expect(offPaste.items.map((game) => game.gameNumber).sort()).toEqual([1, 2]);
		const game1 = offPaste.items.find((game) => game.gameNumber === 1);
		expect(game1?.offPasteMoves).toEqual(
			expect.arrayContaining([
				expect.objectContaining({
					mon: { speciesId: 'garchomp', name: 'Garchomp', spriteId: 'garchomp' },
					move: 'Rock Slide',
					onTeam: true,
				}),
				expect.objectContaining({ move: 'Close Combat' }),
			])
		);

		const rockSlide = await list<PlayedGamePage>('games', '&move=rock%20slide');
		expect(rockSlide.items.map((game) => game.gameNumber)).toEqual([1]);
		const tailwind = await list<PlayedGamePage>('games', '&move=Tailwind');
		expect(tailwind.total).toBe(3);

		const all = await list<PlayedGamePage>('games');
		const game3 = all.items.find((game) => game.source === 'SHOWDOWN' && game.gameNumber === 3);
		expect(game3?.offPasteMoves).toEqual([]);
	});

	it('filters games and matches by the same fields', async () => {
		const db = app.get<Database>(DATABASE);
		const getMe = async () =>
			(await request(server).get('/api/v1/me').set('Cookie', red)).body as { id: string };
		const { items } = await list<MatchPage>('matches');
		const rival = items.find((match) => match.opponentName === 'Rival');
		const blue = items.find((match) => match.opponentName === 'Trainer Blue');
		// Rival was met at a tournament and is tagged Rain; Trainer Blue's set is tagged Charizard
		// (which was taken off Rival).
		const [tournament] = await db
			.insert(tournaments)
			.values({
				source: 'LIMITLESS',
				externalId: 'dddddddddddddddddddddddd',
				name: 'Sunday Cup',
				formatId: FORMAT,
				startsAt: new Date('2026-11-01T09:00:00Z'),
				url: 'https://play.limitlesstcg.com/tournament/dddddddddddddddddddddddd',
			})
			.returning({ id: tournaments.id });
		await db
			.update(matches)
			.set({ tournamentId: tournament?.id, tournamentRoundKey: 'R3', roundLabel: 'Swiss R3' })
			.where(eq(matches.id, rival?.id ?? ''));
		const userId = (await getMe()).id;
		const [charizard, rain] = await db
			.insert(archetypes)
			.values(['Charizard', 'Rain'].map((name) => ({ userId, formatId: FORMAT, name })))
			.returning({ id: archetypes.id });
		await db.insert(matchArchetypes).values([
			{ matchId: blue?.id ?? '', archetypeId: charizard?.id ?? '', assignedBy: 'USER' },
			{ matchId: rival?.id ?? '', archetypeId: rain?.id ?? '', assignedBy: 'USER' },
			{
				matchId: rival?.id ?? '',
				archetypeId: charizard?.id ?? '',
				assignedBy: 'USER',
				hidden: true,
			},
		]);

		const opponents = async (query: string) => {
			const [matchPage, gamePage] = await Promise.all([
				list<MatchPage>('matches', query),
				list<PlayedGamePage>('games', query),
			]);
			return [
				matchPage.items.map((match) => match.opponentName).sort(),
				[...new Set(gamePage.items.map((game) => game.opponentName))].sort(),
			];
		};
		// The tournament's name finds its matches, as the opponent's name does.
		expect(await opponents('&opponent=sunday')).toEqual([['Rival'], ['Rival']]);
		expect(await opponents('&opponent=BLUE')).toEqual([['Trainer Blue'], ['Trainer Blue']]);
		// The match's title too, every word on its own, in any order and with anything between them.
		expect(await opponents('&opponent=swiss%20r3')).toEqual([['Rival'], ['Rival']]);
		expect(await opponents('&opponent=r3%20%20swiss')).toEqual([['Rival'], ['Rival']]);
		expect(await opponents('&opponent=swiss%20r4')).toEqual([[], []]);
		expect(await opponents('&opponent=cup%20rival')).toEqual([['Rival'], ['Rival']]);
		expect(await opponents('&opponent=blue%20trainer')).toEqual([
			['Trainer Blue'],
			['Trainer Blue'],
		]);
		// Rival's match is a Bo1 game, Trainer Blue's a Bo3 set.
		expect(await opponents('&bestOf=3')).toEqual([['Trainer Blue'], ['Trainer Blue']]);
		expect(await opponents('&bestOf=1')).toEqual([['Rival'], ['Rival']]);
		expect(await opponents(`&archetypeId=${charizard?.id}`)).toEqual([
			['Trainer Blue'],
			['Trainer Blue'],
		]);
		// Tagged with any of the tags asked for.
		expect(await opponents(`&archetypeId=${charizard?.id}&archetypeId=${rain?.id}`)).toEqual([
			['Rival', 'Trainer Blue'],
			['Rival', 'Trainer Blue'],
		]);
		// Every Pokémon asked for: only Trainer Blue had Whimsicott with Kingambit.
		expect(await opponents('&opponentSpecies=kingambit&opponentSpecies=whimsicott')).toEqual([
			['Trainer Blue'],
			['Trainer Blue'],
		]);
		expect(await opponents('&opponentSpecies=kingambit&opponentSpecies=sneasler')).toEqual([
			['Rival', 'Trainer Blue'],
			['Rival', 'Trainer Blue'],
		]);
		const seven = Array.from({ length: 7 }, () => 'opponentSpecies=kingambit').join('&');
		const tooMany = await request(server)
			.get(`/api/v1/games?teamId=${teamId}&${seven}`)
			.set('Cookie', red);
		expect(tooMany.status).toBe(400);
		const bestOfTwo = await request(server)
			.get(`/api/v1/matches?teamId=${teamId}&bestOf=2`)
			.set('Cookie', red);
		expect(bestOfTwo.status).toBe(400);
	});

	it('marks a game as reviewed, filters by the mark and takes it off', async () => {
		const { items } = await list<PlayedGamePage>('games');
		const [first] = items;
		const review = (cookie: string, reviewed: boolean) =>
			request(server)
				.post(`/api/v1/games/${first?.id}/review`)
				.set('Cookie', cookie)
				.send({ reviewed });

		const marked = await review(red, true);
		expect(marked.status).toBe(200);
		expect((marked.body as { reviewedAt: string | null }).reviewedAt).toEqual(expect.any(String));
		const reviewed = await list<PlayedGamePage>('games', '&reviewed=true');
		expect(reviewed.items.map((game) => [game.id, game.reviewedAt !== null])).toEqual([
			[first?.id, true],
		]);
		const toReview = await list<PlayedGamePage>('games', '&reviewed=false');
		expect(toReview.total).toBe(items.length - 1);

		const gary = await signUp(server, 'gary-review@example.com');
		expect(errorOf(await review(gary, true)).code).toBe('GAME_NOT_FOUND');
		expect((await review(red, false)).body).toEqual({ reviewedAt: null });
		expect((await list<PlayedGamePage>('games', '&reviewed=true')).total).toBe(0);
	});

	it("exports the team in VS Recorder's format: its replays and Bo3 sets", async () => {
		const exported = await request(server)
			.get(`/api/v1/vs-recorder/exports/${teamId}`)
			.set('Cookie', red);
		expect(exported.status).toBe(200);
		const body = VsRecorderExportSchema.parse(exported.body);
		expect(body.team).toMatchObject({
			pokepaste: null,
			regulation: 'VGC 2026 Regulation M-C',
		});
		// The Bo3 set's three replays, with their logs; Rival's notes have no replay to go with.
		expect(body.replays.map((replay) => [replay.url, replay.result])).toEqual(
			SET.map((replay, index) => [
				`https://replay.pokemonshowdown.com/${replay.id}`,
				index === 1 ? 'win' : 'loss',
			])
		);
		expect(body.replays.every((replay) => replay.battleLog?.includes('|player|'))).toBe(true);
		expect(body.matches).toEqual([
			{
				opponent: 'Trainer Blue',
				notes: '',
				tags: ['Charizard'],
				replayUrls: SET.map((replay) => `https://replay.pokemonshowdown.com/${replay.id}`),
			},
		]);

		const gary = await signUp(server, 'gary-export@example.com');
		const foreign = await request(server)
			.get(`/api/v1/vs-recorder/exports/${teamId}`)
			.set('Cookie', gary);
		expect(errorOf(foreign).code).toBe('TEAM_NOT_FOUND');
	});

	it("exports the team in the app's own format: every match, its tournament and tags", async () => {
		const exported = await request(server).get(`/api/v1/team-files/${teamId}`).set('Cookie', red);
		expect(exported.status).toBe(200);
		const file = TeamFileSchema.parse(exported.body);
		expect(file.team.formatId).toBe(FORMAT);
		expect(file.team.pasteText).toContain('Garchomp');
		const bySource = new Map(file.matches.map((match) => [match.source, match]));
		expect(bySource.get('SHOWDOWN')).toMatchObject({
			opponentName: 'Trainer Blue',
			bestOf: 3,
			tags: [{ name: 'Charizard', hidden: false }],
			tournament: null,
		});
		expect(bySource.get('SHOWDOWN')?.games.map((game) => game.replayUrl)).toEqual(
			SET.map((replay) => `https://replay.pokemonshowdown.com/${replay.id}`)
		);
		// The notes Rival's match was written with: its picks and megas, its round and tournament.
		const rival = bySource.get('CHAMPIONS_MANUAL');
		expect(rival).toMatchObject({
			roundLabel: 'Swiss R3',
			tournament: { externalId: 'dddddddddddddddddddddddd', roundKey: 'R3' },
			tags: [
				{ name: 'Charizard', hidden: true },
				{ name: 'Rain', hidden: false },
			],
		});
		expect(rival?.opponentTeam.map((member) => member.speciesId)).toEqual([
			'kingambit',
			'sneasler',
			'salamence',
			'basculegion',
		]);
		expect(rival?.games[0]?.picks.find((pick) => pick.megaEvolved)?.speciesId).toBe('charizard');
		expect(
			file.tournaments.map((tournament) => [
				tournament.externalId,
				tournament.name,
				tournament.entry,
			])
		).toEqual([['dddddddddddddddddddddddd', 'Sunday Cup', null]]);
		// Archetypes of its format the user made, here the ones tagged by hand.
		expect(file.archetypes.map((archetype) => archetype.name)).toEqual(['Charizard', 'Rain']);
	});

	it('keeps other users out and checks the query', async () => {
		const gary = await signUp(server, 'gary@example.com');
		const foreign = await request(server)
			.get(`/api/v1/analytics/usage?teamId=${teamId}`)
			.set('Cookie', gary);
		expect(foreign.status).toBe(404);
		expect(errorOf(foreign).code).toBe('TEAM_NOT_FOUND');

		const foreignGames = await request(server)
			.get(`/api/v1/games?teamId=${teamId}`)
			.set('Cookie', gary);
		expect(foreignGames.status).toBe(404);

		const badSource = await request(server)
			.get(`/api/v1/analytics/usage?teamId=${teamId}&source=VHS`)
			.set('Cookie', red);
		expect(badSource.status).toBe(400);
	});
});
