import { z } from 'zod';
import { SavePlannedOpponentSchema } from './savePlannedOpponent.schema';

/** A new opposing team for a team's planner, put after the ones already there. */
export const CreatePlannedOpponentSchema = SavePlannedOpponentSchema.extend({
	teamId: z.uuid(),
	/** The match whose opponent team it was taken from. */
	sourceMatchId: z.uuid().optional(),
});

export type CreatePlannedOpponent = z.infer<typeof CreatePlannedOpponentSchema>;
