import type { IPokedataEvent, IPokedataTournament } from '@focus-sash/integrations';

/** What the API reads from Pokedata; tests swap in recorded data. */
export interface IPokedataSource {
	/** Every VGC tournament there, newest first. */
	events(): Promise<IPokedataEvent[]>;
	tournament(tournamentId: string): Promise<IPokedataTournament>;
}
