import { z } from 'zod';

/** A username, 0 for a tie, -1 for a double loss; missing while the match is played. */
const WinnerSchema = z.union([z.string(), z.number()]).nullable().optional().default(null);

/** A match of a tournament (`GET /tournaments/{id}/pairings`). */
export const LimitlessPairingSchema = z.object({
	round: z.number().int(),
	phase: z.number().int(),
	table: z.number().int().nullable().optional().default(null),
	/** Where in a live bracket it was played, e.g. "T8-3", "T2-1". */
	match: z.string().nullable().optional().default(null),
	player1: z.string().min(1),
	/** Missing for a bye or an automatic loss for tardiness. */
	player2: z.string().nullable().optional().default(null),
	winner: WinnerSchema,
	/** Each game's winner by game number; an empty list stands for none. */
	games: z.preprocess(
		(value) => (Array.isArray(value) || value === null || value === undefined ? {} : value),
		z.record(z.string(), z.object({ winner: WinnerSchema }))
	),
});

export const LimitlessPairingsSchema = z.array(LimitlessPairingSchema);

export type LimitlessPairing = z.infer<typeof LimitlessPairingSchema>;
