import { z } from 'zod';
import { PaginationQuerySchema } from '../common/pagination.schema';

/** A Limitless tournament's standings, best placing first; one player's with `player`. */
export const LimitlessStandingsQuerySchema = PaginationQuerySchema.extend({
	/** A username or shown name, whatever its case. */
	player: z.string().trim().min(1).max(100).optional(),
});

export type LimitlessStandingsQuery = z.infer<typeof LimitlessStandingsQuerySchema>;
