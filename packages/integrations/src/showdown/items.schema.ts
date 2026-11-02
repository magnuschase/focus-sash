import { z } from 'zod';

/** The subset of play.pokemonshowdown.com/data/items.js that Focus Sash uses. */
export const ShowdownItemSchema = z.object({
	name: z.string(),
	num: z.number().int().optional(),
	spritenum: z.number().int().optional(),
	/** { "Charizard": "Charizard-Mega-Y" } */
	megaStone: z.record(z.string(), z.string()).optional(),
	isNonstandard: z.string().nullable().optional(),
});

export const ShowdownItemsSchema = z.record(z.string(), ShowdownItemSchema);

export type ShowdownItems = z.infer<typeof ShowdownItemsSchema>;
