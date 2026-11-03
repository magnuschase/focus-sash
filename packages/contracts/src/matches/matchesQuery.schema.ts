import { z } from 'zod';
import { TeamGamesFilterSchema } from './teamGamesFilter.schema';

export const MatchesQuerySchema = TeamGamesFilterSchema.extend({
	/** Part of the opponent's name. */
	opponent: z.string().trim().min(1).max(100).optional(),
});

export type MatchesQuery = z.infer<typeof MatchesQuerySchema>;
