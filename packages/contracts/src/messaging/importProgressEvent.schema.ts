import { z } from 'zod';

/** Published by the worker whenever an import job changes; the API reads the job and streams it. */
export const ImportProgressEventSchema = z.object({
	jobId: z.uuid(),
	userId: z.string(),
});

export type ImportProgressEvent = z.infer<typeof ImportProgressEventSchema>;
