/** A species/form ready to be stored (same shape as the `species` table insert). */
export interface ISpeciesRecord {
	id: string;
	num: number;
	name: string;
	baseSpecies: string;
	forme: string | null;
	types: string[];
	spriteId: string;
	isMega: boolean;
	isNonstandard: string | null;
}
