import { z } from 'zod';

/** A player of a division, in the short field names of Pokedata's standings file. */
export const PokedataPlayerSchema = z.object({
	/** Their id in the tournament: what other players' rounds point at. */
	i: z.number().int(),
	n: z.string().min(1),
	/** Country code. */
	c: z.string().nullable().optional().default(null),
	/** Wins, losses, ties. */
	s: z.tuple([z.number().int(), z.number().int(), z.number().int()]),
	/** The last round they played when they stopped early: dropped, or cut after day 1. */
	d: z.number().int().nullable().optional().default(null),
	/**
	 * Their rounds in order: the opponent's id (-1 for a bye, null for a loss without an opponent),
	 * the points (3, 1 or 0) and the table.
	 */
	r: z.array(z.tuple([z.number().int().nullable(), z.number().int().nullable()]).rest(z.unknown())),
});

/** A division's standings (`standings/{id}_Masters.json`), best placing first. */
export const PokedataStandingsSchema = z.object({
	tournament: z.object({
		title: z.string().min(1),
		date: z.string(),
		/** Swiss rounds of each day. */
		day1: z.number().int().optional().default(0),
		day2: z.number().int().optional().default(0),
	}),
	standings: z.object({ players: z.array(PokedataPlayerSchema) }),
});

export type PokedataPlayer = z.infer<typeof PokedataPlayerSchema>;
export type PokedataStandings = z.infer<typeof PokedataStandingsSchema>;
