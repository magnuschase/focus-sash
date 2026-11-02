import { z } from 'zod';
import { BooleanQuerySchema } from '../common/booleanQuery.schema';
import { PaginationQuerySchema } from '../common/pagination.schema';

export const TeamsQuerySchema = PaginationQuerySchema.extend({
	q: z.string().trim().min(1).max(60).optional(),
	formatId: z.string().min(1).optional(),
	includeArchived: BooleanQuerySchema.default(false),
});

export type TeamsQuery = z.infer<typeof TeamsQuerySchema>;
