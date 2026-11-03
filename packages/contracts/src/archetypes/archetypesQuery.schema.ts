import { z } from 'zod';
import { PaginationQuerySchema } from '../common/pagination.schema';

/** The presets and the user's own archetypes, of one format when given. */
export const ArchetypesQuerySchema = PaginationQuerySchema.extend({
	formatId: z.string().min(1).optional(),
});

export type ArchetypesQuery = z.infer<typeof ArchetypesQuerySchema>;
