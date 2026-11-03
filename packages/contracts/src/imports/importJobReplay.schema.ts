import { z } from 'zod';
import { createPageSchema } from '../common/pagination.schema';
import { ImportJobErrorSchema } from './importJob.schema';
import { IMPORT_REPLAY_STATUS } from './ImportReplayStatus.enum';

/** One replay of an import, in the order it was pasted or found. */
export const ImportJobReplaySchema = z.object({
	position: z.number().int(),
	/** Canonical replay link; private replays keep their password. */
	url: z.string(),
	status: z.enum(IMPORT_REPLAY_STATUS),
	/** Why the replay was not imported; null unless it failed. */
	error: ImportJobErrorSchema.nullable(),
	processedAt: z.iso.datetime().nullable(),
});

export const ImportJobReplayPageSchema = createPageSchema(ImportJobReplaySchema);

export type ImportJobReplay = z.infer<typeof ImportJobReplaySchema>;
export type ImportJobReplayPage = z.infer<typeof ImportJobReplayPageSchema>;
