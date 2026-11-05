import { z } from 'zod';
import { TeamFileSchema } from './teamFile.schema';

/** A team file to import: into a new team from its paste, or into one of the user's teams. */
export const ImportTeamFileSchema = z.object({
	file: TeamFileSchema,
	/** One of the user's teams in the file's format; without one, a new team from its paste. */
	teamId: z.uuid().optional(),
});

export type ImportTeamFile = z.infer<typeof ImportTeamFileSchema>;
