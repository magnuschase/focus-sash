import { z } from 'zod';
import { SavePlannedOpponentSchema } from './savePlannedOpponent.schema';

/** The whole of a planned opponent after an edit, made from the version the editor started with. */
export const UpdatePlannedOpponentSchema = SavePlannedOpponentSchema.extend({
	/** When it has a newer version, someone saved it in the meantime: `409 STALE_VERSION`. */
	version: z.number().int().positive(),
});

export type UpdatePlannedOpponent = z.infer<typeof UpdatePlannedOpponentSchema>;
