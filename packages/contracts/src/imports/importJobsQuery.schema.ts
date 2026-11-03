import { z } from 'zod';
import { createArrayQuerySchema } from '../common/arrayQuery.schema';
import { PaginationQuerySchema } from '../common/pagination.schema';
import { IMPORT_JOB_STATUS } from './ImportJobStatus.enum';

export const ImportJobsQuerySchema = PaginationQuerySchema.extend({
	/** e.g. `?status=QUEUED&status=RUNNING` for the import queue. */
	status: createArrayQuerySchema(z.enum(IMPORT_JOB_STATUS)).optional(),
});

export type ImportJobsQuery = z.infer<typeof ImportJobsQuerySchema>;
