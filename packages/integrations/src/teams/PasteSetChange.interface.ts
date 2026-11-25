import type { StatSpread } from './StatSpread.type';

/** What changes in one set of a paste; a field left out stays as it is. */
export interface IPasteSetChange {
	/** Stat alignment, e.g. "Adamant"; null drops it. */
	nature?: string | null;
	/** EVs (Stat Points in Champions); the stats left out, or null, are 0. */
	evs?: StatSpread | null;
}
