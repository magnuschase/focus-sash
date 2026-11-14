/** What the dex says of Mega Evolution, for archetype scoring. */
export interface IMegaDex {
	baseOf: (speciesId: string) => string;
	isMega: (speciesId: string) => boolean;
	/**
	 * The species another counts as: its base species for a form that only looks different or
	 * changes in battle (Maushold-Four → maushold), else itself (Ninetales-Alola stays itself).
	 */
	sameAs: (speciesId: string) => string;
	/** The Mega form an item (by name) turns its holder into, e.g. Gengarite → gengarmega. */
	megaOfStone: (item: string) => string | undefined;
	/** The Mega forms of a base species, e.g. Charizard → charizardmegax, charizardmegay. */
	megasOfBase: (baseSpecies: string) => string[];
}
