import { describe, expect, it } from 'vitest';
import type { IArchetypeRule } from './ArchetypeRule.interface';
import { scoreArchetypes } from './scoreArchetypes';

/** Rows of one Pokémon each, as every archetype was before rows could hold several. */
const single = (weights: Record<string, number>) =>
	Object.entries(weights).map(([speciesId, weight]) => ({
		speciesIds: [speciesId],
		weight,
		required: false,
	}));

const SUN: IArchetypeRule = {
	id: 'sun',
	tagThreshold: 3,
	groups: single({ charizard: 2, torkoal: 2, venusaur: 1, lilligant: 1 }),
};
const RAIN: IArchetypeRule = {
	id: 'rain',
	tagThreshold: 2,
	groups: single({ pelipper: 1, urshifurapidstrike: 1 }),
};
/** A sun setter and a rain setter: two of either kind is just sun or rain. */
const DOUBLE_WEATHER: IArchetypeRule = {
	id: 'double-weather',
	tagThreshold: 2,
	groups: [
		{ speciesIds: ['charizard', 'torkoal'], weight: 1, required: false },
		{ speciesIds: ['pelipper', 'politoed'], weight: 1, required: false },
	],
};
/** Rain abusers count only with a rain setter. */
const SET_RAIN: IArchetypeRule = {
	id: 'set-rain',
	tagThreshold: 3,
	groups: [
		{ speciesIds: ['pelipper', 'politoed'], weight: 1, required: true },
		{ speciesIds: ['archaludon'], weight: 2, required: false },
		{ speciesIds: ['basculegion'], weight: 1, required: false },
		{ speciesIds: ['kingdra'], weight: 1, required: false },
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

	it('scores a row once, however many of its Pokémon the team has', () => {
		expect(scoreArchetypes(['charizard', 'torkoal'], [DOUBLE_WEATHER], baseOf)).toEqual([]);
		expect(scoreArchetypes(['pelipper', 'politoed'], [DOUBLE_WEATHER], baseOf)).toEqual([]);
		expect(scoreArchetypes(['torkoal', 'politoed'], [DOUBLE_WEATHER], baseOf)).toEqual([
			{ archetypeId: 'double-weather', score: 2 },
		]);
		expect(
			scoreArchetypes(['charizardmegay', 'torkoal', 'pelipper'], [DOUBLE_WEATHER], baseOf)
		).toEqual([{ archetypeId: 'double-weather', score: 2 }]);
	});

	it('fits only teams with a Pokémon of every required row, whatever their score', () => {
		// Three rain abusers without a setter weigh 4, yet are not set rain.
		expect(scoreArchetypes(['archaludon', 'basculegion', 'kingdra'], [SET_RAIN], baseOf)).toEqual(
			[]
		);
		expect(scoreArchetypes(['politoed', 'archaludon'], [SET_RAIN], baseOf)).toEqual([
			{ archetypeId: 'set-rain', score: 3 },
		]);
		// The setter alone has it, but not the threshold.
		expect(scoreArchetypes(['pelipper', 'kingdra'], [SET_RAIN], baseOf)).toEqual([]);
	});
});
