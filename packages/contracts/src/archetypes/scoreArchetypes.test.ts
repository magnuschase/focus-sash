import { describe, expect, it } from 'vitest';
import type { IArchetypeRule } from './ArchetypeRule.interface';
import { scoreArchetypes } from './scoreArchetypes';

const SUN: IArchetypeRule = {
	id: 'sun',
	tagThreshold: 3,
	species: [
		{ speciesId: 'charizard', weight: 2 },
		{ speciesId: 'torkoal', weight: 2 },
		{ speciesId: 'venusaur', weight: 1 },
		{ speciesId: 'lilligant', weight: 1 },
	],
};
const RAIN: IArchetypeRule = {
	id: 'rain',
	tagThreshold: 2,
	species: [
		{ speciesId: 'pelipper', weight: 1 },
		{ speciesId: 'urshifurapidstrike', weight: 1 },
	],
};
const BASE: Record<string, string> = { urshifurapidstrike: 'urshifu', charizardmegay: 'charizard' };
const baseOf = (speciesId: string) => BASE[speciesId] ?? speciesId;

describe('scoreArchetypes', () => {
	it('tags a team whose weights reach the threshold, with its score', () => {
		expect(scoreArchetypes(['charizard', 'venusaur', 'incineroar'], [SUN, RAIN], baseOf)).toEqual([
			{ archetypeId: 'sun', score: 3 },
		]);
		// Two of Sun's partners and no setter fall short.
		expect(scoreArchetypes(['venusaur', 'lilligant', 'pelipper'], [SUN], baseOf)).toEqual([]);
	});

	it('counts a form for its base species, as team preview may hide it', () => {
		expect(scoreArchetypes(['pelipper', 'urshifu'], [RAIN], baseOf)).toEqual([
			{ archetypeId: 'rain', score: 2 },
		]);
		expect(scoreArchetypes(['charizardmegay', 'torkoal'], [SUN], baseOf)).toEqual([
			{ archetypeId: 'sun', score: 4 },
		]);
	});
});
