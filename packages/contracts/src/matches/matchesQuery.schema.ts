import { z } from 'zod';
import { createArrayQuerySchema } from '../common/arrayQuery.schema';
import { TEAM_FIT } from './TeamFit.enum';
import { TeamGamesFilterSchema } from './teamGamesFilter.schema';

export const MatchesQuerySchema = TeamGamesFilterSchema.extend({
	/** The team the matches are filed under; every team of the user's without it. */
	teamId: z.uuid().optional(),
	/** Part of the opponent's name. */
	opponent: z.string().trim().min(1).max(100).optional(),
	/**
	 * Only imported matches whose six (team preview) fits the team they are filed under, another
	 * team or none: `?fit=OTHER_TEAM&fit=NONE` lists the matches outside their team. Without it,
	 * those are left out, as they are from the team's games and statistics.
	 */
	fit: createArrayQuerySchema(z.enum(TEAM_FIT)).optional(),
	/** Only matches tagged with one of these archetypes: `?archetypeId=…&archetypeId=…`. */
	archetypeId: createArrayQuerySchema(z.uuid()).optional(),
});

export type MatchesQuery = z.infer<typeof MatchesQuerySchema>;
