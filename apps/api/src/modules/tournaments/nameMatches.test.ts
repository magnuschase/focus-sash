import { describe, expect, it } from 'vitest';
import { nameMatches } from './nameMatches';

describe('nameMatches', () => {
	const name = 'Alpensee Tour (Reg M-C) #82';

	it('finds every word of the search in any order and case', () => {
		expect(nameMatches(name, 'alpensee')).toBe(true);
		expect(nameMatches(name, '#82   TOUR')).toBe(true);
		expect(nameMatches(name, 'alpensee #83')).toBe(false);
	});

	it('ignores accents on either side', () => {
		expect(nameMatches('Pokémon Cup', 'pokemon')).toBe(true);
		expect(nameMatches('Pokemon Cup', 'Pokémon')).toBe(true);
	});
});
