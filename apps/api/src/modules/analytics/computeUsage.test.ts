import { describe, expect, it } from 'vitest';
import { computeUsage } from './computeUsage';
import { member, monLookup, teamGame } from './teamGame.fixture';

const SIX = ['charizard', 'venusaur', 'garchomp', 'grimmsnarl', 'pelipper', 'archaludon'].map(
	(speciesId, index) => member(index + 1, speciesId)
);
const baseOf = (speciesId: string) => (speciesId === 'charizardmegay' ? 'charizard' : speciesId);

describe('computeUsage', () => {
	it('counts brought, led and mega games of each member with their win rates', () => {
		const usage = computeUsage(
			[
				teamGame('WIN', ['charizard*', 'venusaur', 'garchomp', 'grimmsnarl']),
				teamGame('LOSS', ['garchomp', 'grimmsnarl', 'charizard*', 'venusaur']),
				teamGame('WIN', ['garchomp*', 'grimmsnarl', 'archaludon', 'pelipper']),
				// No result yet: left out.
				teamGame(null, ['charizard', 'venusaur', 'garchomp', 'grimmsnarl']),
			],
			SIX,
			monLookup,
			baseOf
		);

		expect(usage.games).toBe(3);
		const charizard = usage.members[0];
		expect(charizard?.brought).toMatchObject({ games: 2, wins: 1, losses: 1, winPct: 50 });
		expect(charizard?.brought.usagePct).toBeCloseTo(66.67, 1);
		expect(charizard?.led).toMatchObject({ games: 1, wins: 1 });
		expect(charizard?.mega).toMatchObject({ games: 2, wins: 1 });
		expect(usage.members[4]?.led).toMatchObject({ games: 0, winPct: null });
	});

	it('ranks lead pairs by games and by a win rate that one lucky game cannot top', () => {
		const games = [
			...Array.from({ length: 5 }, () =>
				teamGame('WIN', ['garchomp', 'grimmsnarl', 'charizard', 'venusaur'])
			),
			teamGame('LOSS', ['grimmsnarl', 'garchomp', 'charizard', 'venusaur']),
			teamGame('WIN', ['charizard', 'pelipper', 'garchomp', 'venusaur']),
		];

		const { leadPairs } = computeUsage(games, SIX, monLookup, baseOf);

		const names = (pair: (typeof leadPairs.best)[number]) => pair.mons.map((mon) => mon.speciesId);
		// Lead order does not matter: Grimmsnarl + Garchomp is the same pair as Garchomp + Grimmsnarl.
		expect(leadPairs.mostCommon.map(names)).toEqual([
			['garchomp', 'grimmsnarl'],
			['charizard', 'pelipper'],
		]);
		expect(leadPairs.mostCommon[0]).toMatchObject({ games: 6, wins: 5, losses: 1 });
		expect(leadPairs.best.map(names)[0]).toEqual(['garchomp', 'grimmsnarl']);
	});

	it('matches a pick to the member of the same base species', () => {
		const usage = computeUsage(
			[teamGame('WIN', ['charizardmegay', 'venusaur'])],
			SIX,
			monLookup,
			baseOf
		);

		expect(usage.members[0]?.brought.games).toBe(1);
	});
});
