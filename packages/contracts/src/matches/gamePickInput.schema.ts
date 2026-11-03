import { z } from 'zod';

/** A Pokémon one side brought to a game, as noted by hand. */
export const GamePickInputSchema = z.object({
	speciesId: z.string().trim().min(1).max(60),
	megaEvolved: z.boolean().default(false),
	/** The turn it mega evolved, when noted; only with `megaEvolved`. */
	megaTurn: z.number().int().min(1).max(99).nullable().default(null),
});

export type GamePickInput = z.infer<typeof GamePickInputSchema>;
