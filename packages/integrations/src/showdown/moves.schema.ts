import { z } from 'zod';

/** The subset of play.pokemonshowdown.com/data/moves.json that Focus Sash uses. */
export const ShowdownMoveSchema = z.object({
	num: z.number().int().optional(),
	name: z.string(),
	type: z.string(),
	category: z.string(),
	/** Z-moves name their crystal, e.g. "Pikanium Z". */
	isZ: z.union([z.string(), z.boolean()]).optional(),
	/** Max and G-Max moves. */
	isMax: z.union([z.string(), z.boolean()]).optional(),
	isNonstandard: z.string().nullable().optional(),
});

export const ShowdownMovesSchema = z.record(z.string(), ShowdownMoveSchema);

export type ShowdownMoves = z.infer<typeof ShowdownMovesSchema>;
