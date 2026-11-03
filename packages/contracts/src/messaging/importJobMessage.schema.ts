import { z } from 'zod';

/** Body of `import.*` messages: the job row holds everything the worker needs. */
export const ImportJobMessageSchema = z.object({
	jobId: z.uuid(),
});

export type ImportJobMessage = z.infer<typeof ImportJobMessageSchema>;
