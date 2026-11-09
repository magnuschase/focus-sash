import { z } from 'zod';

/** Pokedata's VGC tournaments, a page at a time; with `q`, those named like it. */
export const PokedataTournamentsQuerySchema = z.object({
	q: z.string().trim().min(1).max(100).optional(),
	page: z.coerce.number().int().min(1).max(50).default(1),
	pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

export type PokedataTournamentsQuery = z.infer<typeof PokedataTournamentsQuerySchema>;
