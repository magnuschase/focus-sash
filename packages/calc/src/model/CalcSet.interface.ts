import type { StatName } from './StatName.type';

/** What a set says of a Pokémon; anything it leaves out starts blank. */
export interface ICalcSet {
	sps?: Partial<Record<StatName, number>>;
	nature?: string;
	ability?: string;
	item?: string;
	moves?: string[];
}
