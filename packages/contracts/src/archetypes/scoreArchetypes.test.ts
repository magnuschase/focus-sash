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
/** Perish trap needs Mega Gengar, the Shadow Tag one: any Gengar is not enough. */
const PERISH_TRAP: IArchetypeRule = {
	id: 'perish-trap',
	tagThreshold: 1,
	groups: [{ speciesIds: ['gengarmega'], weight: 1, required: true }],
};
const BASE: Record<string, string> = {
	urshifurapidstrike: 'urshifu',
	charizardmegay: 'charizard',
	gengarmega: 'gengar',
};
/** Forms that only look different from their base species. */
const SAME: Record<string, string> = { mausholdfour: 'maushold', vivillonpolar: 'vivillon' };
const dex = {
	baseOf: (speciesId: string) => BASE[speciesId] ?? speciesId,
	isMega: (speciesId: string) => speciesId.includes('mega'),
	sameAs: (speciesId: string) => SAME[speciesId] ?? speciesId,
};
const SNOW: IArchetypeRule = {
	id: 'snow',
	tagThreshold: 1,
	groups: single({ ninetalesalola: 1, abomasnow: 1 }),
};
const TRICK_ROOM: IArchetypeRule = {
	id: 'trick-room',
	tagThreshold: 1,
	groups: single({ maushold: 1 }),
};
const score = (six: string[], archetypes: IArchetypeRule[], megas: string[] = []) =>
	scoreArchetypes({ six, megas }, archetypes, dex);

describe('scoreArchetypes', () => {
	it('tags a team whose weights reach the threshold, with its score', () => {
		expect(score(['charizard', 'venusaur', 'incineroar'], [SUN, RAIN])).toEqual([
			{ archetypeId: 'sun', score: 3 },
		]);
		// Two of Sun's partners and no setter fall short.
		expect(score(['venusaur', 'lilligant', 'pelipper'], [SUN])).toEqual([]);
	});

	it('counts a hidden form for any of its forms, as team preview may hide it', () => {
		expect(score(['pelipper', 'urshifu'], [RAIN])).toEqual([{ archetypeId: 'rain', score: 2 }]);
		expect(score(['charizardmegay', 'torkoal'], [SUN])).toEqual([{ archetypeId: 'sun', score: 4 }]);
	});

	it('counts a form for its species only when it just looks different', () => {
		expect(score(['mausholdfour'], [TRICK_ROOM])).toEqual([
			{ archetypeId: 'trick-room', score: 1 },
		]);
		// Alolan Ninetales sets snow, not sun; Ninetales is no Alolan Ninetales either.
		expect(score(['ninetalesalola', 'venusaur', 'lilligant'], [SUN])).toEqual([]);
		expect(score(['ninetales'], [SNOW])).toEqual([]);
		expect(score(['ninetalesalola'], [SNOW, SUN])).toEqual([{ archetypeId: 'snow', score: 1 }]);
	});

	it('scores a row once, however many of its Pokémon the team has', () => {
		expect(score(['charizard', 'torkoal'], [DOUBLE_WEATHER])).toEqual([]);
		expect(score(['pelipper', 'politoed'], [DOUBLE_WEATHER])).toEqual([]);
		expect(score(['torkoal', 'politoed'], [DOUBLE_WEATHER])).toEqual([
			{ archetypeId: 'double-weather', score: 2 },
		]);
		expect(score(['charizardmegay', 'torkoal', 'pelipper'], [DOUBLE_WEATHER])).toEqual([
			{ archetypeId: 'double-weather', score: 2 },
		]);
	});

	it('counts a Mega form only when the team showed it, and its base form for any', () => {
		expect(score(['gengar', 'politoed'], [PERISH_TRAP])).toEqual([]);
		expect(score(['gengar', 'politoed'], [PERISH_TRAP], ['gengarmega'])).toEqual([
			{ archetypeId: 'perish-trap', score: 1 },
		]);
		// A Mega Charizard is still a Charizard for the rows that ask for any.
		expect(score(['charizardmegay', 'torkoal'], [SUN], ['charizardmegay'])).toEqual([
			{ archetypeId: 'sun', score: 4 },
		]);
	});

	it('fits only teams with a Pokémon of every required row, whatever their score', () => {
		// Three rain abusers without a setter weigh 4, yet are not set rain.
		expect(score(['archaludon', 'basculegion', 'kingdra'], [SET_RAIN])).toEqual([]);
		expect(score(['politoed', 'archaludon'], [SET_RAIN])).toEqual([
			{ archetypeId: 'set-rain', score: 3 },
		]);
		// The setter alone has it, but not the threshold.
		expect(score(['pelipper', 'kingdra'], [SET_RAIN])).toEqual([]);
	});
});
