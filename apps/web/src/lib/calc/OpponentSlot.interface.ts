import type { ICalcPokemon } from '@focus-sash/calc';

/** A Pokémon of the opponent's team, as it was saved on the calculator. */
export interface IOpponentSlot {
	id: number;
	pokemon: ICalcPokemon;
}
