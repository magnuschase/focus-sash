import { z } from 'zod';
import { BooleanQuerySchema } from '../common/booleanQuery.schema';
import { TeamGamesFilterSchema } from './teamGamesFilter.schema';

export const GamesQuerySchema = TeamGamesFilterSchema.extend({
	/** Only games where the user's side used this move, e.g. "Snarl". */
	move: z.string().trim().min(1).max(40).optional(),
	/** Only games where the user's side used a move that is not in the team's paste. */
	offPaste: BooleanQuerySchema.optional(),
	/** Only the games the user marked as reviewed (`true`) or not yet (`false`). */
	reviewed: BooleanQuerySchema.optional(),
});

export type GamesQuery = z.infer<typeof GamesQuerySchema>;
