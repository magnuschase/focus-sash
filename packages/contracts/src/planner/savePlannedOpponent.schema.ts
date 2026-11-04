import { z } from 'zod';
import { OpponentMemberInputSchema } from '../matches/opponentMemberInput.schema';
import { MatchupPlanInputSchema } from './matchupPlanInput.schema';

/** Everything the user notes about an opposing team they prepare for. */
export const SavePlannedOpponentSchema = z.object({
	/** e.g. the player and their archetype, "Wolfe's Sun". */
	name: z.string().trim().min(1).max(60),
	notes: z.string().max(20_000).default(''),
	/** In team preview order; at least the Pokémon known so far. */
	opponentTeam: z.array(OpponentMemberInputSchema).min(1).max(6),
	/** In order; business rule 8 holds for each. */
	plans: z.array(MatchupPlanInputSchema).max(10).default([]),
});

export type SavePlannedOpponent = z.infer<typeof SavePlannedOpponentSchema>;
