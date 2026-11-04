import { z } from 'zod';
import { BooleanQuerySchema } from '../common/booleanQuery.schema';
import { PaginationQuerySchema } from '../common/pagination.schema';

/** The user's tournaments, latest first; only the followed ones with `followed=true`. */
export const TournamentsQuerySchema = PaginationQuerySchema.extend({
	followed: BooleanQuerySchema.optional(),
});

export type TournamentsQuery = z.infer<typeof TournamentsQuerySchema>;
