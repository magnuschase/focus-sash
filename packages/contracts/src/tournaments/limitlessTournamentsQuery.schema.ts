import { z } from 'zod';

/**
 * Recent Limitless tournaments of a format and custom ones that may be of it, a page at a time; with
 * `q`, those named like it.
 */
export const LimitlessTournamentsQuerySchema = z.object({
	formatId: z.string().min(1),
	q: z.string().trim().min(1).max(100).optional(),
	page: z.coerce.number().int().min(1).max(50).default(1),
	pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

export type LimitlessTournamentsQuery = z.infer<typeof LimitlessTournamentsQuerySchema>;
