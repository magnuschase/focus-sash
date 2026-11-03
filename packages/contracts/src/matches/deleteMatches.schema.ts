import { z } from 'zod';

/** Matches deleted in one go, e.g. games of a wrong import. */
export const MAX_MATCHES_PER_ACTION = 100;

export const DeleteMatchesSchema = z.object({
	matchIds: z.array(z.uuid()).min(1).max(MAX_MATCHES_PER_ACTION),
});

export const DeleteMatchesResultSchema = z.object({
	/** Matches of the user's that were deleted; ids of others are ignored. */
	deleted: z.number().int(),
});

export type DeleteMatches = z.infer<typeof DeleteMatchesSchema>;
export type DeleteMatchesResult = z.infer<typeof DeleteMatchesResultSchema>;
