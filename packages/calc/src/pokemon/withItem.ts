import type { ICalcPokemon } from '../model/CalcPokemon.interface';
import { withHitsFor } from './withHitsFor';

const STATUS_FROM_ITEM: Record<string, string> = {
	'Flame Orb': 'Burned',
	'Toxic Orb': 'Badly Poisoned',
};

/** The Pokémon with another item: an orb sets its status, and the status goes with the orb. */
export const withItem = (pokemon: ICalcPokemon, item: string): ICalcPokemon => {
	const orbStatus = STATUS_FROM_ITEM[pokemon.item];
	const fromOrb = orbStatus !== undefined && pokemon.status === orbStatus;
	return {
		...pokemon,
		item,
		status: STATUS_FROM_ITEM[item] ?? (fromOrb ? 'Healthy' : pokemon.status),
		moves: withHitsFor(pokemon.moves, pokemon.ability, item),
	};
};
