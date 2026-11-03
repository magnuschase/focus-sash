import { z } from 'zod';
import { createArrayQuerySchema } from '../common/arrayQuery.schema';
import { PaginationQuerySchema } from '../common/pagination.schema';
import { MATCH_RESULT } from './MatchResult.enum';
import { MATCH_SOURCE } from './MatchSource.enum';

/** Filters shared by a team's game and match lists. */
export const TeamGamesFilterSchema = PaginationQuerySchema.extend({
	teamId: z.uuid(),
	/** `?source=SHOWDOWN&source=CHAMPIONS_MANUAL`; all sources by default. */
	source: createArrayQuerySchema(z.enum(MATCH_SOURCE)).optional(),
	result: z.enum(MATCH_RESULT).optional(),
	/** Species id the opponent had, e.g. "incineroar". */
	opponentSpecies: z.string().trim().min(1).max(60).optional(),
});

export type TeamGamesFilter = z.infer<typeof TeamGamesFilterSchema>;
