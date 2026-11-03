/** What automatic tagging needs of an archetype. */
export interface IArchetypeRule {
	id: string;
	/** The weights an opponent team has to add up to. */
	tagThreshold: number;
	species: Array<{ speciesId: string; weight: number }>;
}
