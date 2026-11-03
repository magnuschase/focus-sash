import { z } from 'zod';
import { createPageSchema, PaginationQuerySchema } from '../common/pagination.schema';

export const SpeciesSchema = z.object({
	id: z.string(),
	num: z.number().int(),
	name: z.string(),
	baseSpecies: z.string(),
	forme: z.string().nullable(),
	types: z.array(z.string()),
	spriteId: z.string(),
	isMega: z.boolean(),
	/** First, second and hidden ability, as far as it has them. */
	abilities: z.array(z.string()),
});

export const SpeciesQuerySchema = PaginationQuerySchema.extend({
	q: z.string().trim().min(1).max(50).optional(),
});

export const SpeciesPageSchema = createPageSchema(SpeciesSchema);

export type Species = z.infer<typeof SpeciesSchema>;
export type SpeciesQuery = z.infer<typeof SpeciesQuerySchema>;
export type SpeciesPage = z.infer<typeof SpeciesPageSchema>;
