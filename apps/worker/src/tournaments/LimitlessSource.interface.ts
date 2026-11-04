import type {
	LimitlessDetails,
	LimitlessPairing,
	LimitlessStanding,
} from '@focus-sash/integrations';

/** What a sync reads from Limitless; tests swap in recorded data. */
export interface ILimitlessSource {
	details(tournamentId: string): Promise<LimitlessDetails>;
	standings(tournamentId: string): Promise<LimitlessStanding[]>;
	pairings(tournamentId: string): Promise<LimitlessPairing[]>;
}
