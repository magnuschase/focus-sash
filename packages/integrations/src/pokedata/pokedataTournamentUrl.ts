import { pokedataUrl } from './pokedataUrl';

/** The page of a tournament on Pokedata: its Masters division, the one players of age are in. */
export const pokedataTournamentUrl = (tournamentId: string) =>
	pokedataUrl(`/${tournamentId}/Masters`);
