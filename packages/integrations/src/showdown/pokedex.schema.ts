import { z } from 'zod';

/** The subset of play.pokemonshowdown.com/data/pokedex.json that Focus Sash uses. */
export const PokedexEntrySchema = z.object({
	num: z.number().int().optional(),
	name: z.string(),
	types: z.array(z.string()).optional(),
	baseSpecies: z.string().optional(),
	forme: z.string().optional(),
	/** { "0": "Defiant", "1": "Supreme Overlord", "H": "Pressure" } */
	abilities: z.record(z.string(), z.string()).optional(),
	isNonstandard: z.string().nullable().optional(),
	/** For a form only taken in battle: the form(s) it changes from, e.g. "Meowstic-F". */
	battleOnly: z.union([z.string(), z.array(z.string())]).optional(),
	/** Forms that only look different, which Showdown gives no full entry, e.g. "Vivillon-Polar". */
	cosmeticFormes: z.array(z.string()).optional(),
});

export const PokedexSchema = z.record(z.string(), PokedexEntrySchema);

export type PokedexEntry = z.infer<typeof PokedexEntrySchema>;
export type Pokedex = z.infer<typeof PokedexSchema>;
