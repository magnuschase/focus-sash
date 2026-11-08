import { maxHpOf, type ICalcPokemon } from '@focus-sash/calc';

/** What a slot keeps: the set, not the moment; a saved Pokémon comes back healthy and unboosted. */
export const toSavedPokemon = (pokemon: ICalcPokemon): ICalcPokemon => ({
	...pokemon,
	boosts: { at: 0, df: 0, sa: 0, sd: 0, sp: 0 },
	status: 'Healthy',
	currentHp: maxHpOf(pokemon),
});
