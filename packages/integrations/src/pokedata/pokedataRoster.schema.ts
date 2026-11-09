import { z } from 'zod';

const text = z.string().nullable();

/** A Pokémon of a team sheet: dex id, form code, nature, tera type, ability, name, item, moves. */
const PokedataMemberSchema = z.tuple([
	z.unknown(),
	z.unknown(),
	text,
	z.unknown(),
	text,
	z.string().min(1),
	text,
	z.array(z.string()),
]);

/** A player's registration (`RosterData/{id}.json`), for every division. */
export const PokedataEntrySchema = z.object({
	n: z.string(),
	c: z.string().nullable().optional().default(null),
	/** "M", "S" or "J". */
	d: z.string(),
	/** Null when Pokedata has no team sheet we can read. */
	tl: z.array(PokedataMemberSchema).nullable().optional().default(null).catch(null),
});

export const PokedataRosterSchema = z.array(PokedataEntrySchema);

export type PokedataEntry = z.infer<typeof PokedataEntrySchema>;
export type PokedataRoster = z.infer<typeof PokedataRosterSchema>;
