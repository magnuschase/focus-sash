import type { IGameFilterValues } from './GameFilterValues.interface';

/** Every game or match. */
export const NO_GAME_FILTERS: IGameFilterValues = {
	result: null,
	bestOf: null,
	source: null,
	archetypeId: null,
	opponent: '',
	opponentPokemon: [],
	title: '',
};
