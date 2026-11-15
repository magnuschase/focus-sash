import { z } from 'zod';

/** The tags of a match or a planned opponent team after the user's edit; the others are taken off. */
export const SetMatchTagsSchema = z.object({
	archetypeIds: z.array(z.uuid()).max(10),
	/**
	 * Tags by name: an archetype of the format with that name (whatever its case), or else a new tag
	 * given by hand only.
	 */
	names: z.array(z.string().trim().min(1).max(40)).max(10).default([]),
});

export type SetMatchTags = z.infer<typeof SetMatchTagsSchema>;
