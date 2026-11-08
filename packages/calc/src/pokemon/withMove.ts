import type { CalcMove } from '../model/CalcMoves.type';
import type { ICalcPokemon } from '../model/CalcPokemon.interface';
import { createMove } from './createMove';

/** The Pokémon with another move in a slot, as the data has it. */
export const withMove = (pokemon: ICalcPokemon, slot: number, name: string): ICalcPokemon => ({
	...pokemon,
	moves: pokemon.moves.map((move, index) =>
		index === slot ? createMove(name, pokemon.ability, pokemon.item) : move
	) as CalcMove,
});
