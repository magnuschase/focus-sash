import type { StatsMon } from '@focus-sash/contracts';

/** Name and sprite of a species id. */
export type MonLookup = (speciesId: string) => StatsMon;
