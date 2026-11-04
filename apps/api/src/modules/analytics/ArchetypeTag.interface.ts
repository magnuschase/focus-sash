/** An archetype a match is tagged with (not one taken off). */
export interface IArchetypeTag {
	matchId: string;
	archetypeId: string;
	name: string;
	/** Null for a preset. */
	userId: string | null;
	/** Null for a tag given by hand only. */
	tagThreshold: number | null;
}
