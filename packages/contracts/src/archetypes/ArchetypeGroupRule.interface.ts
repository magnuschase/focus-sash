/** A row of an archetype's Pokémon, as automatic tagging needs it. */
export interface IArchetypeGroupRule {
	/** Pokémon doing the same job: a team with any of them scores the weight once. */
	speciesIds: string[];
	weight: number;
	/** The archetype fits only teams with one of these Pokémon, whatever their score. */
	required: boolean;
}
