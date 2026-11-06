import { describe, expect, it } from 'vitest';
import type { IArchetypeTag } from './ArchetypeTag.interface';
import { computeArchetypes } from './computeArchetypes';
import { member, monLookup, teamGame } from './teamGame.fixture';

const MEMBERS = ['charizard', 'venusaur', 'garchomp', 'pelipper', 'archaludon', 'grimmsnarl'].map(
	(speciesId, index) => member(index + 1, speciesId)
);
const tag = (
	matchId: string,
	archetypeId: string,
	tagThreshold: number | null = 3
): IArchetypeTag => ({
	matchId,
	archetypeId,
	name: archetypeId.charAt(0).toUpperCase() + archetypeId.slice(1),
	color: archetypeId === 'sun' ? 'AMBER' : null,
	userId: archetypeId === 'rain' ? null : 'user',
	tagThreshold,
});
const baseOf = (speciesId: string) => speciesId;

describe('computeArchetypes', () => {
	it('records the games and sets against each archetype, with leads and brings', () => {
		const set = (matchId: string, matchResult: 'WIN' | 'LOSS', results: Array<'WIN' | 'LOSS'>) =>
			results.map((result, index) =>
				teamGame(result, ['charizard*', 'venusaur', 'garchomp', 'archaludon'], [], {
					matchId,
					matchResult,
					playedAt: `2026-11-0${index + 1}T10:00:00Z`,
				})
			);
		const result = computeArchetypes(
			[
				...set('a', 'WIN', ['WIN', 'LOSS', 'WIN']),
				...set('b', 'LOSS', ['LOSS', 'LOSS']),
				teamGame('WIN', ['pelipper', 'archaludon'], [], { matchId: 'c' }),
				teamGame(null, ['pelipper', 'archaludon'], [], { matchId: 'd' }),
			],
			[tag('a', 'sun'), tag('b', 'sun'), tag('b', 'rain'), tag('c', 'balance', null)],
			MEMBERS,
			monLookup,
			baseOf
		);

		expect(result.games).toBe(6);
		expect(result.untaggedMatches).toBe(0);
		expect(result.archetypes.map((row) => row.archetype)).toEqual([
			{ id: 'sun', name: 'Sun', color: 'AMBER', preset: false, byHand: false },
			{ id: 'rain', name: 'Rain', color: null, preset: true, byHand: false },
			{ id: 'balance', name: 'Balance', color: null, preset: false, byHand: true },
		]);
		const [sun, , balance] = result.archetypes;
		expect(sun).toMatchObject({
			games: { games: 5, wins: 2, losses: 3 },
			matches: { games: 2, wins: 1, losses: 1 },
		});
		expect(sun?.mostCommonLeadPair?.mons.map((mon) => mon.speciesId)).toEqual([
			'charizard',
			'venusaur',
		]);
		expect(sun?.mostBrought.map((row) => [row.mon.speciesId, row.games])).toEqual([
			['charizard', 5],
			['venusaur', 5],
			['garchomp', 5],
			['archaludon', 5],
		]);
		expect(balance?.mostCommonLeadPair).toMatchObject({ games: 1, wins: 1 });
	});

	it('counts the matches with no tag and leaves out games without a result', () => {
		const result = computeArchetypes(
			[
				teamGame('WIN', ['pelipper', 'archaludon'], [], { matchId: 'x' }),
				teamGame(null, [], [], { matchId: 'y' }),
			],
			[],
			MEMBERS,
			monLookup,
			baseOf
		);
		expect(result).toEqual({ games: 1, untaggedMatches: 1, archetypes: [] });
	});
});
