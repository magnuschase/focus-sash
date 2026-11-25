import type { StatSpread } from './StatSpread.type';

/** What is known of one Pokémon of a team, to write it out as Showdown does. */
export interface IExportedSet {
	/** Its name with its form, as Showdown writes it, e.g. "Floette-Eternal". */
	species: string;
	item: string | null;
	ability: string | null;
	nature: string | null;
	/** In Champions, its Stat Points (written as EVs, as pastes carry them). */
	evs: StatSpread | null;
	moves: string[];
}
