import { z } from 'zod';
import { ImportJobSchema } from '../imports/importJob.schema';

/** What an import from VS Recorder did. */
export const VsRecorderImportSchema = z.object({
	/** The team it went into, new or chosen. */
	team: z.object({ id: z.uuid(), name: z.string() }),
	/** The queued import of its replays (with their notes and tags); null without replays. */
	job: ImportJobSchema.nullable(),
	plannedOpponents: z.number().int(),
	/** What could not be brought over, e.g. a planned team whose paste could not be read. */
	warnings: z.array(z.string()),
});

export type VsRecorderImport = z.infer<typeof VsRecorderImportSchema>;
