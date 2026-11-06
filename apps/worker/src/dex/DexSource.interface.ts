import type { IItemRecord, IMoveRecord, ISpeciesRecord } from '@focus-sash/integrations';

/** Where the dex comes from (Pokémon Showdown); tests swap in recorded data. */
export interface IDexSource {
	species(): Promise<ISpeciesRecord[]>;
	items(): Promise<IItemRecord[]>;
	moves(): Promise<IMoveRecord[]>;
}
