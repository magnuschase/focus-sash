import { z } from 'zod';
import { HttpUrlSchema } from '../common/httpUrl.schema';
import { GamePickInputSchema } from './gamePickInput.schema';
import { MATCH_RESULT } from './MatchResult.enum';

/** One game of a match as noted by hand. */
export const GameInputSchema = z.object({
	/** Null while the game is still being played; only the last game may lack one. */
	result: z.enum(MATCH_RESULT).nullable(),
	notes: z.string().max(10_000).default(''),
	/** What the user brought, in order: two leads, then up to two in the back; empty if not noted. */
	picks: z.array(GamePickInputSchema).max(4).default([]),
	opponentPicks: z.array(GamePickInputSchema).max(4).default([]),
	/** A recording of the game, e.g. on YouTube, for a game without a Showdown replay. */
	videoUrl: HttpUrlSchema.nullable().default(null),
});

export type GameInput = z.infer<typeof GameInputSchema>;
