import type {
	LimitlessDetails,
	LimitlessStanding,
	LimitlessTournament,
} from '@focus-sash/integrations';

/** What the API reads from Limitless; tests swap in recorded data. */
export interface ILimitlessSource {
	/** A format's latest tournaments, newest first: the ones a search looks through. */
	latestTournaments(format: string): Promise<LimitlessTournament[]>;
	details(tournamentId: string): Promise<LimitlessDetails>;
	standings(tournamentId: string): Promise<LimitlessStanding[]>;
}
