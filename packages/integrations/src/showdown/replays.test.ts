import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import type { FetchLike } from '../http/fetchJson';
import { fetchShowdownReplay } from './fetchShowdownReplay';
import { findBestOfSetId } from './findBestOfSetId';
import { findReplayLinks } from './findReplayLinks';
import { findMegaTurns } from './findMegaTurns';
import { parseReplayUrl } from './parseReplayUrl';
import { replayUrl } from './replayUrl';
import { searchShowdownReplays } from './searchShowdownReplays';

const GAME_2 = readFileSync(
	new URL('./__fixtures__/replay.bo3-game2.json', import.meta.url),
	'utf8'
);
const ID = 'gen9championsvgc2026regmcbo3-2708521668';

const jsonFetch = (body: unknown) =>
	vi.fn<FetchLike>(() =>
		Promise.resolve(new Response(typeof body === 'string' ? body : JSON.stringify(body)))
	);

describe('findReplayLinks', () => {
	it('finds replays anywhere in pasted text, once each, in order', () => {
		const text = [
			`GG! https://replay.pokemonshowdown.com/${ID}?p2.`,
			'<a href="https://replay.pokemonshowdown.com/gen9championsvgc2026regmc-2700000001">G1</a>',
			`[game 3](replay.pokemonshowdown.com/${ID}-a1b2c3d4pw), round 4-2, bo3-1`,
			'gen9championsvgc2026regmc-2700000002 https://pokepast.es/8a4d3c2b1e0f9a77',
		].join('\n');

		expect(findReplayLinks(text)).toEqual([
			{ id: ID, password: 'a1b2c3d4' },
			{ id: 'gen9championsvgc2026regmc-2700000001', password: null },
			{ id: 'gen9championsvgc2026regmc-2700000002', password: null },
		]);
	});

	it('finds nothing in text without replays', () => {
		expect(findReplayLinks('lost to sneasler again, 2-1 in game-3')).toEqual([]);
	});
});

describe('parseReplayUrl', () => {
	it.each([
		[`https://replay.pokemonshowdown.com/${ID}`, { id: ID, password: null }],
		[`replay.pokemonshowdown.com/${ID}?p2`, { id: ID, password: null }],
		[`https://replay.pokemonshowdown.com/${ID}.json`, { id: ID, password: null }],
		[`https://replay.pokemonshowdown.com/${ID}-a1b2c3d4pw`, { id: ID, password: 'a1b2c3d4' }],
		[
			'https://replay.pokemonshowdown.com/smogtours-gen9vgc2026regmc-912345',
			{ id: 'smogtours-gen9vgc2026regmc-912345', password: null },
		],
		[`  ${ID.toUpperCase()}  `, { id: ID, password: null }],
	])('reads %s', (input, ref) => {
		expect(parseReplayUrl(input)).toEqual(ref);
	});

	it.each([
		'https://play.pokemonshowdown.com/battle-gen9championsvgc2026regmc-1',
		'https://pokepast.es/8a4d3c2b1e0f9a77',
		'gen9championsvgc2026regmc',
		'not a replay',
	])('rejects %s', (input) => {
		expect(parseReplayUrl(input)).toBeNull();
	});

	it('round-trips through replayUrl', () => {
		const ref = { id: ID, password: 'a1b2c3d4' };
		expect(parseReplayUrl(replayUrl(ref))).toEqual(ref);
	});
});

describe('fetchShowdownReplay', () => {
	it('fetches the JSON of a private replay with its password', async () => {
		const fetchImpl = jsonFetch(GAME_2);

		const replay = await fetchShowdownReplay({ id: ID, password: 'a1b2c3d4' }, { fetchImpl });

		expect(fetchImpl.mock.calls[0]?.[0]).toBe(
			`https://replay.pokemonshowdown.com/${ID}-a1b2c3d4pw.json`
		);
		expect(replay).toMatchObject({
			id: ID,
			formatid: 'gen9championsvgc2026regmcbo3',
			players: ['Trainer Red', 'Trainer Blue'],
			uploadtime: 1793692704,
		});
	});
});

describe('searchShowdownReplays', () => {
	const result = (n: number) => ({
		id: `gen9championsvgc2026regmc-${n}`,
		format: '[Gen 9 Champions] VGC 2026 Reg M-C',
		players: ['Trainer Red', 'Trainer Blue'],
		uploadtime: 1_800_000_000 - n,
		rating: null,
	});

	it('returns 50 replays and the cursor for the next page when Showdown sends 51', async () => {
		const fetchImpl = jsonFetch(Array.from({ length: 51 }, (_, index) => result(index)));

		const page = await searchShowdownReplays(
			{ username: 'Trainer Red', formatId: 'gen9championsvgc2026regmc', before: 1_900_000_000 },
			{ fetchImpl }
		);

		expect(fetchImpl.mock.calls[0]?.[0]).toBe(
			'https://replay.pokemonshowdown.com/search.json?user=Trainer+Red&format=gen9championsvgc2026regmc&before=1900000000'
		);
		expect(page.replays).toHaveLength(50);
		expect(page.nextBefore).toBe(1_800_000_000 - 49);
	});

	it('marks the last page', async () => {
		const page = await searchShowdownReplays(
			{ username: 'Trainer Red', formatId: 'gen9championsvgc2026regmc' },
			{ fetchImpl: jsonFetch([result(1)]) }
		);

		expect(page).toMatchObject({ replays: [result(1)], nextBefore: null });
	});
});

describe('battle log helpers', () => {
	const { log } = JSON.parse(GAME_2) as { log: string };

	it('finds the Bo3 set every game links to', () => {
		expect(findBestOfSetId(log)).toBe('bestof3-gen9championsvgc2026regmcbo3-2708520996');
		expect(findBestOfSetId('|player|p1|Trainer Red\n|turn|1')).toBeNull();
		// A private set's link carries its password; the set id leaves it out.
		expect(
			findBestOfSetId(
				'|uhtml|bestof|<h2><strong>Game 2</strong> of <a href="/game-bestof3-gen9championsvgc2026regmcbo3-2706955176-j27euoh2p7lsjfnkro1o1g4tt87u944pw">a best-of-3</a></h2>'
			)
		).toBe('bestof3-gen9championsvgc2026regmcbo3-2706955176');
	});

	it('finds the turn each side mega evolved', () => {
		expect(findMegaTurns(log)).toEqual({ p1: 1, p2: 2 });
		expect(findMegaTurns('|turn|1\n|move|p1a: Charizard|Protect')).toEqual({ p1: null, p2: null });
	});
});
