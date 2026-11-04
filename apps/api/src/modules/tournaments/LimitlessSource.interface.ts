import type {
	ILimitlessTournamentsQuery,
	LimitlessDetails,
	LimitlessStanding,
	LimitlessTournament,
} from '@focus-sash/integrations';

/** What the API reads from Limitless; tests swap in recorded data. */
export interface ILimitlessSource {
	tournaments(query: ILimitlessTournamentsQuery): Promise<LimitlessTournament[]>;
	details(tournamentId: string): Promise<LimitlessDetails>;
	standings(tournamentId: string): Promise<LimitlessStanding[]>;
}
