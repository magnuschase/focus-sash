import { fetchText, type IFetchJsonOptions } from '../http/fetchJson';
import { parseTeambuilderTables } from './parseTeambuilderTables';

export const SHOWDOWN_TEAMBUILDER_TABLES_URL =
	'https://play.pokemonshowdown.com/data/teambuilder-tables.js';

/** The ids of the items Pokémon Champions has, as Showdown's teambuilder offers them. */
export const fetchChampionsItemIds = async (options?: IFetchJsonOptions) => {
	// Every format's tables in one file of about 16 MB: give it time.
	const tables = parseTeambuilderTables(
		await fetchText(SHOWDOWN_TEAMBUILDER_TABLES_URL, { timeoutMs: 60_000, ...options })
	);
	return tables.champions.items.filter((entry): entry is string => typeof entry === 'string');
};
