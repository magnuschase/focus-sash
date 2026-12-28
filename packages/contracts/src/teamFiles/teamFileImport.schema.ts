import { z } from 'zod';
import { ImportJobSchema } from '../imports/importJob.schema';

/** What importing a team file did. */
export const TeamFileImportSchema = z.object({
	team: z.object({ id: z.uuid(), name: z.string() }),
	/** Matches noted by hand or from a tournament, added now. */
	matches: z.number().int(),
	/** Matches the user has already (the same note, round or replay), left as they are. */
	skippedMatches: z.number().int(),
	/** The queued import of the matches played on Showdown, read again from their replays. */
	job: ImportJobSchema.nullable(),
	archetypes: z.number().int(),
	plannedOpponents: z.number().int(),
	/** What could not be brought over, e.g. a match that breaks a rule. */
	warnings: z.array(z.string()),
});

export type TeamFileImport = z.infer<typeof TeamFileImportSchema>;
