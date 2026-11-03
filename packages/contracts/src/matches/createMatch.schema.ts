import { z } from 'zod';
import { MatchNotesSchema } from './matchNotes.schema';

/** A match noted by hand, e.g. at a Pokémon Champions tournament, which has no replays. */
export const CreateMatchSchema = MatchNotesSchema.extend({
	/** One of the user's teams in use. */
	teamId: z.uuid(),
});

export type CreateMatch = z.infer<typeof CreateMatchSchema>;
