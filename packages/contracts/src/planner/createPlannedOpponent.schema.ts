import { z } from 'zod';
import { POKEDATA_TOURNAMENT_ID } from '../tournaments/pokedataTournamentId';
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
	/** The Pokedata tournament whose standings it was taken from. */
	pokedataTournamentId: z
		.string()
		.regex(POKEDATA_TOURNAMENT_ID, 'A Pokedata tournament id')
		.optional(),
}).refine(
	(input) =>
		[input.sourceMatchId, input.limitlessTournamentId, input.pokedataTournamentId].filter(Boolean)
			.length <= 1,
	{
		message: 'Take it from a match or from one tournament, not several',
		path: ['limitlessTournamentId'],
	}
);

export type CreatePlannedOpponent = z.infer<typeof CreatePlannedOpponentSchema>;
