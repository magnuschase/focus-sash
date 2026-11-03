import { z } from 'zod';
import { createPageSchema, PaginationQuerySchema } from '../common/pagination.schema';

export const MoveSchema = z.object({
	id: z.string(),
	name: z.string(),
	type: z.string(),
	/** Physical, Special or Status. */
	category: z.string(),
});

export const MovesQuerySchema = PaginationQuerySchema.extend({
	q: z.string().trim().min(1).max(50).optional(),
});

export const MovePageSchema = createPageSchema(MoveSchema);

export type Move = z.infer<typeof MoveSchema>;
export type MovesQuery = z.infer<typeof MovesQuerySchema>;
export type MovePage = z.infer<typeof MovePageSchema>;
