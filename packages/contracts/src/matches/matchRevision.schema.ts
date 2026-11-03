import { z } from 'zod';
import { REVISION_SOURCE } from './RevisionSource.enum';

/** One version of a match in its history. */
export const MatchRevisionSchema = z.object({
	/** The match version it produced; the current one equals the match's `version`. */
	revision: z.number().int(),
	source: z.enum(REVISION_SOURCE),
	createdAt: z.iso.datetime(),
	/** What changed from the version before, e.g. "Game 3 removed"; empty for the first. */
	changes: z.array(z.string()),
});

export type MatchRevision = z.infer<typeof MatchRevisionSchema>;
