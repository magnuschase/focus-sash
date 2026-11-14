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
	/**
	 * For a form only taken in battle (a Mega form, Palafin-Hero): the species it is out of battle,
	 * e.g. raichumegax → raichu, meowsticfmega → meowsticf. Null for every other species.
	 */
	outOfBattle: string | null;
	/** A form that only looks different (Vivillon-Polar, Gastrodon-East), with its species' data. */
	isCosmetic: boolean;
	/** Its abilities in Showdown's order (first, second, hidden). */
	abilities: string[];
	isNonstandard: string | null;
}
