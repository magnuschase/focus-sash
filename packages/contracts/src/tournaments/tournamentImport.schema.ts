import { z } from 'zod';
import { ImportJobSchema } from '../imports/importJob.schema';
import { TournamentSchema } from './tournament.schema';

/** An import queued for a tournament: the job, and the tournament as known before it runs. */
export const TournamentImportSchema = z.object({
	job: ImportJobSchema,
	tournament: TournamentSchema,
});

export type TournamentImport = z.infer<typeof TournamentImportSchema>;
