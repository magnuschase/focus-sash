import { describe, expect, it } from 'vitest';
import { findShownMegas } from './findShownMegas';
import type { IMegaDex } from './MegaDex.interface';

const BASE: Record<string, string> = {
	gengarmega: 'gengar',
	charizardmegax: 'charizard',
	charizardmegay: 'charizard',
};
const STONES: Record<string, string> = {
	Gengarite: 'gengarmega',
	'Charizardite Y': 'charizardmegay',
};
const dex: IMegaDex = {
	baseOf: (speciesId) => BASE[speciesId] ?? speciesId,
	isMega: (speciesId) => speciesId in BASE,
	sameAs: (speciesId) => speciesId,
	megaOfStone: (item) => STONES[item],
	megasOfBase: (base) => Object.keys(BASE).filter((speciesId) => BASE[speciesId] === base),
};
const member = (speciesId: string, item: string | null = null) => ({ speciesId, item });

describe('findShownMegas', () => {
	it('reads a Mega from its stone on the team sheet, held by its own species', () => {
		expect(
			findShownMegas({ members: [member('gengar', 'Gengarite')], megaEvolved: [] }, dex)
		).toEqual(['gengarmega']);
		// A stone on another Pokémon makes no Mega; a Gengar without one is not shown as Mega.
		expect(
			findShownMegas(
				{
					members: [member('politoed', 'Gengarite'), member('gengar', 'Leftovers')],
					megaEvolved: [],
				},
				dex
			)
		).toEqual([]);
	});

	it('takes a Pokémon that mega evolved as each of its Megas, unless its stone says which', () => {
		expect(
			findShownMegas({ members: [member('charizard')], megaEvolved: ['charizard'] }, dex)
		).toEqual(['charizardmegax', 'charizardmegay']);
		expect(
			findShownMegas(
				{ members: [member('charizard', 'Charizardite Y')], megaEvolved: ['charizard'] },
				dex
			)
		).toEqual(['charizardmegay']);
	});

	it('keeps a six that names the Mega form itself', () => {
		expect(findShownMegas({ members: [member('gengarmega')], megaEvolved: [] }, dex)).toEqual([
			'gengarmega',
		]);
	});
});
