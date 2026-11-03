import { z } from 'zod';
import { StatsMonSchema } from './statsMon.schema';

/** Moves the six used, counted from replay logs (manual notes do not record moves). */
export const TeamMovesSchema = z.object({
	/** Games with a replay the counts come from. */
	replayGames: z.number().int(),
	members: z.array(
		z.object({
			mon: StatsMonSchema,
			/** In-battle name, e.g. the nickname. */
			displayName: z.string(),
			uses: z.number().int(),
			/** Most used first. */
			moves: z.array(
				z.object({
					move: z.string(),
					count: z.number().int(),
					/** Share of the Pokémon's move uses, 0–100. */
					pct: z.number(),
					/** One of the four moves in the team's paste. */
					inPaste: z.boolean(),
				})
			),
		})
	),
});

export type TeamMoves = z.infer<typeof TeamMovesSchema>;
