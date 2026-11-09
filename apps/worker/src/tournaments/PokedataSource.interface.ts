import type { IPokedataTournament } from '@focus-sash/integrations';

/** What a sync reads from Pokedata; tests swap in recorded data. */
export interface IPokedataSource {
	tournament(tournamentId: string): Promise<IPokedataTournament>;
}
