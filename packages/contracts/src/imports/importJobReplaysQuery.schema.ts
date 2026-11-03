import { z } from 'zod';
import { PaginationQuerySchema } from '../common/pagination.schema';
import { IMPORT_REPLAY_STATUS } from './ImportReplayStatus.enum';

export const ImportJobReplaysQuerySchema = PaginationQuerySchema.extend({
	status: z.enum(IMPORT_REPLAY_STATUS).optional(),
});

export type ImportJobReplaysQuery = z.infer<typeof ImportJobReplaysQuerySchema>;
