import { ARCHETYPE_MAX_GROUPS, ARCHETYPE_MAX_SPECIES, PALETTE_COLOR } from '@focus-sash/contracts';
import { z } from 'zod';

const MonSchema = z.object({
	speciesId: z.string(),
	name: z.string(),
	spriteId: z.string().nullable(),
});

/**
 * The archetype editor: its name, the formats it is restricted to (none: every format), rows of Pokémon doing the same job with their weights
 * (some required) and the threshold. Rows without Pokémon are left out; without any it is a tag
 * given by hand only.
 */
export const ArchetypeFormSchema = z
	.object({
		name: z.string().trim().min(1, 'Name it').max(40, 'At most 40 characters'),
		formatIds: z.array(z.string()),
		description: z.string().trim().max(500, 'At most 500 characters'),
		color: z.enum(PALETTE_COLOR).nullable(),
		tagThreshold: z.number({ error: 'Set a threshold' }).int().min(1).max(120),
		/** A preset every user has; admins only, when adding one. */
		preset: z.boolean(),
		groups: z
			.array(
				z.object({
					pokemon: z.array(MonSchema),
					weight: z.number().int().min(1).max(10),
					required: z.boolean(),
				})
			)
			.max(ARCHETYPE_MAX_GROUPS)
			.refine(
				(rows) => rows.flatMap((row) => row.pokemon).length <= ARCHETYPE_MAX_SPECIES,
				`At most ${ARCHETYPE_MAX_SPECIES} Pokémon in all`
			)
			.refine((rows) => {
				const ids = rows.flatMap((row) => row.pokemon.map((mon) => mon.speciesId));
				return new Set(ids).size === ids.length;
			}, 'A Pokémon can be in one row only'),
	})
	.refine(
		(values) =>
			!values.groups.some((row) => row.pokemon.length) ||
			values.groups.reduce((total, row) => total + (row.pokemon.length ? row.weight : 0), 0) >=
				values.tagThreshold,
		{ message: 'Its rows cannot reach the threshold', path: ['tagThreshold'] }
	);

export type ArchetypeFormValues = z.infer<typeof ArchetypeFormSchema>;
