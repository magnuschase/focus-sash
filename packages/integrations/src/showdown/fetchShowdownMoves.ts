import { fetchJson, type IFetchJsonOptions } from '../http/fetchJson';
import { ShowdownMovesSchema } from './moves.schema';

export const SHOWDOWN_MOVES_URL = 'https://play.pokemonshowdown.com/data/moves.json';

export const fetchShowdownMoves = (options?: IFetchJsonOptions) =>
	fetchJson(SHOWDOWN_MOVES_URL, ShowdownMovesSchema, options);
