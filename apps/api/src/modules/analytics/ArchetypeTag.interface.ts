import type { PaletteColor } from '@focus-sash/contracts';

/** An archetype a match is tagged with (not one taken off). */
export interface IArchetypeTag {
	matchId: string;
	archetypeId: string;
	name: string;
	color: PaletteColor | null;
	/** Null for a preset. */
	userId: string | null;
	/** Null for a tag given by hand only. */
	tagThreshold: number | null;
}
