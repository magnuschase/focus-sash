import { z } from 'zod';

/** Recent Limitless tournaments of a format, a page at a time. */
export const LimitlessTournamentsQuerySchema = z.object({
	formatId: z.string().min(1),
	page: z.coerce.number().int().min(1).max(50).default(1),
	pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

export type LimitlessTournamentsQuery = z.infer<typeof LimitlessTournamentsQuerySchema>;
