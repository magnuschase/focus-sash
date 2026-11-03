import { z } from 'zod';
import { MAX_MATCHES_PER_ACTION } from './deleteMatches.schema';

/** Matches to keep in the team they are filed under, even though their six is another one. */
export const KeepMatchesSchema = z.object({
	matchIds: z.array(z.uuid()).min(1).max(MAX_MATCHES_PER_ACTION),
});

export const KeepMatchesResultSchema = z.object({
	/** Matches now kept; those kept already and others' ids are left alone. */
	kept: z.number().int(),
});

export type KeepMatches = z.infer<typeof KeepMatchesSchema>;
export type KeepMatchesResult = z.infer<typeof KeepMatchesResultSchema>;
