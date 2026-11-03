import { z } from 'zod';

/** A list of the teambuilder: ids, with `["header", "…"]` rows between groups. */
const TeambuilderListSchema = z.array(z.union([z.string(), z.array(z.string())]));

/** The subset of play.pokemonshowdown.com/data/teambuilder-tables.js that Focus Sash uses. */
export const TeambuilderTablesSchema = z.object({
	/** Pokémon Champions: what its teambuilder offers. */
	champions: z.object({ items: TeambuilderListSchema }),
});

export type TeambuilderTables = z.infer<typeof TeambuilderTablesSchema>;
