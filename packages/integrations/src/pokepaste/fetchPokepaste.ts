import { fetchJson, type IFetchJsonOptions } from '../http/fetchJson';
import { PokepasteSchema } from './pokepaste.schema';

const POKEPASTE_URL =
	/^(?:https?:\/\/)?(?:www\.)?pokepast\.es\/([0-9a-f]{8,32})(?:\/(?:raw|json))?\/?$/i;

/** Extracts the paste id from a pokepast.es link (with or without /raw, /json, protocol). */
export const parsePokepasteId = (url: string): string | null =>
	POKEPASTE_URL.exec(url.trim())?.[1]?.toLowerCase() ?? null;

export const pokepasteJsonUrl = (id: string) => `https://pokepast.es/${id}/json`;

export const fetchPokepaste = (id: string, options?: IFetchJsonOptions) =>
	fetchJson(pokepasteJsonUrl(id), PokepasteSchema, options);
