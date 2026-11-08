import sets from '../data/sets.json';
import type { ICalcSet } from '../model/CalcSet.interface';

/** Sample sets of the format, by species and then by name. */
export const SETS = sets as unknown as Record<string, Record<string, ICalcSet>>;
