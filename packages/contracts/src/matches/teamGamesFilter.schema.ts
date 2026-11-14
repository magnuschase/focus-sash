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
	/** `1` for Bo1 games only, `3` for Bo3 sets only (and their games); both by default. */
	bestOf: z.coerce
		.number()
		.pipe(z.union([z.literal(1), z.literal(3)]))
		.optional(),
	/** Only matches tagged with one of these archetypes: `?archetypeId=…&archetypeId=…`. */
	archetypeId: createArrayQuerySchema(z.uuid()).optional(),
	/**
	 * Words found in the opponent's name or in the name of the tournament the match was played at,
	 * each anywhere and in any order.
	 */
	opponent: z.string().trim().min(1).max(100).optional(),
	/**
	 * Species ids the opponent had, every one of them (in their six or brought to a game):
	 * `?opponentSpecies=incineroar&opponentSpecies=kingambit`.
	 */
	opponentSpecies: createArrayQuerySchema(z.string().trim().min(1).max(60), 6).optional(),
	/** Words found in the match's title, each anywhere: "umbrenews r6" finds "UmbreNews · Swiss R6". */
	title: z.string().trim().min(1).max(100).optional(),
});

export type TeamGamesFilter = z.infer<typeof TeamGamesFilterSchema>;
