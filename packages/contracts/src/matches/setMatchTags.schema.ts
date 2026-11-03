import { z } from 'zod';

/** The archetypes a match is tagged with after the user's edit; the others are taken off. */
export const SetMatchTagsSchema = z.object({
	archetypeIds: z.array(z.uuid()).max(10),
});

export type SetMatchTags = z.infer<typeof SetMatchTagsSchema>;
