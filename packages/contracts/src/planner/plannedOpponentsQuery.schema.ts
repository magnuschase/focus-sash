import { z } from 'zod';
import { createArrayQuerySchema } from '../common/arrayQuery.schema';
import { PaginationQuerySchema } from '../common/pagination.schema';

/** A team's planned opponents in the planner's order. */
export const PlannedOpponentsQuerySchema = PaginationQuerySchema.extend({
	teamId: z.uuid(),
	/**
	 * Only opponents with every one of these Pokémon (or a form of it) in their six:
	 * `?species=incineroar&species=torkoal`.
	 */
	species: createArrayQuerySchema(z.string().trim().min(1).max(60)).optional(),
});

export type PlannedOpponentsQuery = z.infer<typeof PlannedOpponentsQuerySchema>;
