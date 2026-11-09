import { fetchJson, type IFetchJsonOptions } from '../http/fetchJson';
import { PokedataRosterSchema } from './pokedataRoster.schema';
import { PokedataStandingsSchema } from './pokedataStandings.schema';
import { pokedataUrl } from './pokedataUrl';
import { toPokedataTournament } from './toPokedataTournament';

/** A tournament's Masters division: Pokedata's own "Standings JSON" and "Roster JSON" together. */
export const fetchPokedataTournament = async (
	tournamentId: string,
	options?: IFetchJsonOptions
) => {
	const [standings, roster] = await Promise.all([
		fetchJson(
			pokedataUrl(`/standings/${tournamentId}_Masters.json`),
			PokedataStandingsSchema,
			options
		),
		fetchJson(pokedataUrl(`/RosterData/${tournamentId}.json`), PokedataRosterSchema, options),
	]);
	return toPokedataTournament(standings, roster);
};
