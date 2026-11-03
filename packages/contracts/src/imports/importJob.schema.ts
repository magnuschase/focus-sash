import { z } from 'zod';
import { createPageSchema } from '../common/pagination.schema';
import { IMPORT_JOB_KIND } from './ImportJobKind.enum';
import { IMPORT_JOB_STATUS } from './ImportJobStatus.enum';

/** e.g. { code: "NOT_YOUR_REPLAY", message: "None of your Showdown names played in this replay (…)" }. */
export const ImportJobErrorSchema = z.object({
	code: z.string(),
	message: z.string(),
});

export const ImportJobSchema = z.object({
	id: z.uuid(),
	kind: z.enum(IMPORT_JOB_KIND),
	status: z.enum(IMPORT_JOB_STATUS),
	/** Null when each replay is filed under the team whose six matches its team preview. */
	teamId: z.uuid().nullable(),
	/** Replays to import; 0 while a username import is still searching. */
	total: z.number().int(),
	processed: z.number().int(),
	imported: z.number().int(),
	/** Replays already in the user's notes. */
	skipped: z.number().int(),
	/** Replays that could not be imported; `GET /imports/:id/replays?status=FAILED` says why. */
	failed: z.number().int(),
	/** Why the whole import stopped; null when it ran to the end. */
	error: ImportJobErrorSchema.nullable(),
	createdAt: z.iso.datetime(),
	startedAt: z.iso.datetime().nullable(),
	finishedAt: z.iso.datetime().nullable(),
});

export const ImportJobPageSchema = createPageSchema(ImportJobSchema);

export type ImportJobError = z.infer<typeof ImportJobErrorSchema>;
export type ImportJob = z.infer<typeof ImportJobSchema>;
export type ImportJobPage = z.infer<typeof ImportJobPageSchema>;
