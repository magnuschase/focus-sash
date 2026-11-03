import { z } from 'zod';
import { ARCHETYPE_TAG_SOURCE } from '../archetypes/ArchetypeTagSource.enum';

/** An archetype a match's opponent team is tagged with. */
export const MatchTagSchema = z.object({
	archetypeId: z.uuid(),
	name: z.string(),
	assignedBy: z.enum(ARCHETYPE_TAG_SOURCE),
	/** What the opponent team scored for an automatic tag. */
	score: z.number().int().nullable(),
});

export type MatchTag = z.infer<typeof MatchTagSchema>;
