import type { ICalcPokemon } from '../model/CalcPokemon.interface';
import { abilityToggleDefault } from './abilityToggleDefault';
import { withHitsFor } from './withHitsFor';

/** The Pokémon with another ability: its toggle and the hits of its moves follow. */
export const withAbility = (pokemon: ICalcPokemon, ability: string): ICalcPokemon => ({
	...pokemon,
	ability,
	abilityOn: abilityToggleDefault(ability) ?? false,
	supremeOverlord: 0,
	rivalryGender: '',
	moves: withHitsFor(pokemon.moves, ability, pokemon.item),
});
