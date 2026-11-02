import { fetchJson, type IFetchJsonOptions } from '../http/fetchJson';
import { PokedexSchema } from './pokedex.schema';

export const SHOWDOWN_POKEDEX_URL = 'https://play.pokemonshowdown.com/data/pokedex.json';

export const fetchShowdownPokedex = (options?: IFetchJsonOptions) =>
	fetchJson(SHOWDOWN_POKEDEX_URL, PokedexSchema, options);
