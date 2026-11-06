import { z } from 'zod';
import { ARCHETYPE_TAG_SOURCE } from '../archetypes/ArchetypeTagSource.enum';
import { PALETTE_COLOR } from '../common/PaletteColor.enum';

/** An archetype a match's opponent team is tagged with. */
export const MatchTagSchema = z.object({
	archetypeId: z.uuid(),
	name: z.string(),
	/** The archetype's colour. */
	color: z.enum(PALETTE_COLOR).nullable(),
	assignedBy: z.enum(ARCHETYPE_TAG_SOURCE),
	/** What the opponent team scored for an automatic tag. */
	score: z.number().int().nullable(),
});

export type MatchTag = z.infer<typeof MatchTagSchema>;
