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
	/**
	 * The species it counts as when opposing teams are compared: its base species when it differs
	 * from it only in looks or in battle (same types and abilities, e.g. Maushold-Four, Palafin-Hero),
	 * else itself (Ninetales-Alola, Rotom-Wash, a Mega form).
	 */
	sameAs: string;
	/** Its abilities in Showdown's order (first, second, hidden). */
	abilities: string[];
	isNonstandard: string | null;
}
