import { z } from 'zod';
import { PaginationQuerySchema } from '../common/pagination.schema';

/**
 * The presets and the user's own archetypes; those that apply to a format when given (restricted to it
 * or to none).
 */
export const ArchetypesQuerySchema = PaginationQuerySchema.extend({
	formatId: z.string().min(1).optional(),
});

export type ArchetypesQuery = z.infer<typeof ArchetypesQuerySchema>;
