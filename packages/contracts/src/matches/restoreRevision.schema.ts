import { z } from 'zod';

/** Brings back an older version of a match, as a new revision made from `version`. */
export const RestoreRevisionSchema = z.object({
	/** The match's current version: a newer one on the server gives `409 STALE_VERSION`. */
	version: z.number().int().positive(),
});

export type RestoreRevision = z.infer<typeof RestoreRevisionSchema>;
