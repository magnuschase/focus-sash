import { z } from 'zod';
import { SavePlannedOpponentSchema } from './savePlannedOpponent.schema';

/**
 * A new opposing team for a team's planner, put after the ones already there: typed in or pasted,
 * or taken from one of the user's matches or a tournament's standings.
 */
export const CreatePlannedOpponentSchema = SavePlannedOpponentSchema.extend({
	teamId: z.uuid(),
	/** The match whose opponent team it was taken from. */
	sourceMatchId: z.uuid().optional(),
	/** The Limitless tournament whose standings it was taken from. */
	limitlessTournamentId: z
		.string()
		.regex(/^[0-9a-f]{24}$/i, 'A Limitless tournament id')
		.optional(),
}).refine((input) => !(input.sourceMatchId && input.limitlessTournamentId), {
	message: 'Take it from a match or from a tournament, not both',
	path: ['limitlessTournamentId'],
});

export type CreatePlannedOpponent = z.infer<typeof CreatePlannedOpponentSchema>;
