import { z } from 'zod';
import { StatsMonSchema } from '../analytics/statsMon.schema';
import { createPageSchema } from '../common/pagination.schema';

/** A kind of opposing team and the Pokémon that tell it apart. */
export const ArchetypeSchema = z.object({
	id: z.uuid(),
	formatId: z.string(),
	name: z.string(),
	description: z.string(),
	/** A preset every user has, kept by admins; otherwise the user's own. */
	preset: z.boolean(),
	/**
	 * The weights of its Pokémon an opponent team has to add up to for the automatic tag; null for
	 * a tag given by hand only, without Pokémon.
	 */
	tagThreshold: z.number().int().nullable(),
	species: z.array(z.object({ mon: StatsMonSchema, weight: z.number().int() })),
	/** Matches of the user's tagged with it. */
	matches: z.number().int(),
	updatedAt: z.iso.datetime(),
});

export const ArchetypePageSchema = createPageSchema(ArchetypeSchema);

export type Archetype = z.infer<typeof ArchetypeSchema>;
export type ArchetypePage = z.infer<typeof ArchetypePageSchema>;
