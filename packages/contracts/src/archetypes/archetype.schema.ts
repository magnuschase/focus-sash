import { z } from 'zod';
import { StatsMonSchema } from '../analytics/statsMon.schema';
import { createPageSchema } from '../common/pagination.schema';
import { PALETTE_COLOR } from '../common/PaletteColor.enum';

/** A kind of opposing team and the Pokémon that tell it apart. */
export const ArchetypeSchema = z.object({
	id: z.uuid(),
	/** The formats it is restricted to; none when it applies to every format, those to come included. */
	formatIds: z.array(z.string()),
	name: z.string(),
	description: z.string(),
	/** Tints its tags; none by default. */
	color: z.enum(PALETTE_COLOR).nullable(),
	/** A preset every user has, kept by admins; otherwise the user's own. */
	preset: z.boolean(),
	/**
	 * The weights of its Pokémon an opponent team has to add up to for the automatic tag; null for
	 * a tag given by hand only, without Pokémon.
	 */
	tagThreshold: z.number().int().nullable(),
	/**
	 * Its Pokémon in rows of Pokémon doing the same job, in order: a team with any of a row's scores
	 * its weight once, and has to have one of every required row's.
	 */
	groups: z.array(
		z.object({
			pokemon: z.array(StatsMonSchema),
			weight: z.number().int(),
			required: z.boolean(),
		})
	),
	/** Matches of the user's tagged with it, of every format. */
	matches: z.number().int(),
	/** The same matches by format; only the formats with any. */
	matchesByFormat: z.array(z.object({ formatId: z.string(), matches: z.number().int() })),
	updatedAt: z.iso.datetime(),
});

export const ArchetypePageSchema = createPageSchema(ArchetypeSchema);

export type Archetype = z.infer<typeof ArchetypeSchema>;
export type ArchetypePage = z.infer<typeof ArchetypePageSchema>;
