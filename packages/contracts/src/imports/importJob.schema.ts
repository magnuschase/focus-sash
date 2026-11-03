import { z } from 'zod';
import { createPageSchema } from '../common/pagination.schema';
import { IMPORT_JOB_KIND } from './ImportJobKind.enum';
import { IMPORT_JOB_STATUS } from './ImportJobStatus.enum';

export const ImportJobErrorSchema = z.object({
	/** The replay link or id that failed. */
	target: z.string(),
	code: z.string(),
	message: z.string(),
});

export const ImportJobSchema = z.object({
	id: z.uuid(),
	kind: z.enum(IMPORT_JOB_KIND),
	status: z.enum(IMPORT_JOB_STATUS),
	teamId: z.uuid(),
	/** Replays found so far (a username search grows it page by page). */
	total: z.number().int(),
	processed: z.number().int(),
	imported: z.number().int(),
	/** Replays already in the user's notes. */
	skipped: z.number().int(),
	errors: z.array(ImportJobErrorSchema),
	createdAt: z.iso.datetime(),
	startedAt: z.iso.datetime().nullable(),
	finishedAt: z.iso.datetime().nullable(),
});

export const ImportJobPageSchema = createPageSchema(ImportJobSchema);

export type ImportJobError = z.infer<typeof ImportJobErrorSchema>;
export type ImportJob = z.infer<typeof ImportJobSchema>;
export type ImportJobPage = z.infer<typeof ImportJobPageSchema>;
