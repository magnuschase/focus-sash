import { z } from 'zod';
import { MatchupPlanInputSchema } from './matchupPlanInput.schema';
import { PlannedOpponentMemberInputSchema } from './plannedOpponentMemberInput.schema';
import { PALETTE_COLOR } from '../common/PaletteColor.enum';

/** Everything the user notes about an opposing team they prepare for. */
export const SavePlannedOpponentSchema = z.object({
	/** e.g. the player and their archetype, "Wolfe's Sun". */
	name: z.string().trim().min(1).max(60),
	notes: z.string().max(20_000).default(''),
	/** Tints its card; none by default. */
	color: z.enum(PALETTE_COLOR).nullable().default(null),
	/** In team preview order; at least the Pokémon known so far. */
	opponentTeam: z.array(PlannedOpponentMemberInputSchema).min(1).max(6),
	/** In order; business rule 8 holds for each. */
	plans: z.array(MatchupPlanInputSchema).max(10).default([]),
	/** The pokepast.es link the six was imported from; null when typed in or taken elsewhere. */
	pasteUrl: z.string().trim().min(1).max(200).nullable().default(null),
});

export type SavePlannedOpponent = z.infer<typeof SavePlannedOpponentSchema>;
