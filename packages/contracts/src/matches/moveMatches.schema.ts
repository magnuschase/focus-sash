import { z } from 'zod';
import { MAX_MATCHES_PER_ACTION } from './deleteMatches.schema';

export const MoveMatchesSchema = z.object({
	matchIds: z.array(z.uuid()).min(1).max(MAX_MATCHES_PER_ACTION),
	/** One of the user's teams in use, in the matches' format. */
	teamId: z.uuid(),
});

export const MoveMatchesResultSchema = z.object({
	/** Matches moved, or kept in the team they were under already; others are left alone. */
	moved: z.number().int(),
});

export type MoveMatches = z.infer<typeof MoveMatchesSchema>;
export type MoveMatchesResult = z.infer<typeof MoveMatchesResultSchema>;
