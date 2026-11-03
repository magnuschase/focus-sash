import { z } from 'zod';
import { GameInputSchema } from './gameInput.schema';
import { MatchNotesSchema } from './matchNotes.schema';

/** The whole of a match's notes after an edit, made from the version the editor started with. */
export const UpdateMatchSchema = MatchNotesSchema.extend({
	/** When the match has a newer version, someone saved it in the meantime: `409 STALE_VERSION`. */
	version: z.number().int().positive(),
	/**
	 * The games in order: the match's own by id (in their order; leaving one out deletes it), then
	 * new ones without an id. A game keeps its replay.
	 */
	games: z
		.array(GameInputSchema.extend({ id: z.uuid().optional() }))
		.min(1)
		.max(3),
});

export type UpdateMatch = z.infer<typeof UpdateMatchSchema>;
