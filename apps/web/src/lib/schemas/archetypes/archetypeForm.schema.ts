import { ARCHETYPE_MAX_SPECIES } from '@focus-sash/contracts';
import { z } from 'zod';

const MonSchema = z.object({
	speciesId: z.string(),
	name: z.string(),
	spriteId: z.string().nullable(),
});

/**
 * The archetype editor: its name and format, the Pokémon with their weights and the threshold.
 * Without Pokémon it is a tag given by hand only.
 */
export const ArchetypeFormSchema = z
	.object({
		name: z.string().trim().min(1, 'Name it').max(40, 'At most 40 characters'),
		formatId: z.string().min(1, 'Pick a format'),
		description: z.string().trim().max(500, 'At most 500 characters'),
		tagThreshold: z.number({ error: 'Set a threshold' }).int().min(1).max(120),
		/** A preset every user has; admins only, when adding one. */
		preset: z.boolean(),
		species: z
			.array(z.object({ mon: MonSchema.nullable(), weight: z.number().int().min(1).max(10) }))
			.max(ARCHETYPE_MAX_SPECIES)
			.refine((rows) => {
				const ids = rows.flatMap((row) => (row.mon ? [row.mon.speciesId] : []));
				return new Set(ids).size === ids.length;
			}, 'A Pokémon can be in it once'),
	})
	.refine(
		(values) =>
			!values.species.some((row) => row.mon) ||
			values.species.reduce((total, row) => total + (row.mon ? row.weight : 0), 0) >=
				values.tagThreshold,
		{ message: 'Its Pokémon cannot reach the threshold', path: ['tagThreshold'] }
	);

export type ArchetypeFormValues = z.infer<typeof ArchetypeFormSchema>;
