import { z } from 'zod';

export const ARCHETYPE_MAX_SPECIES = 12;

/** An archetype as created or edited: its name, Pokémon with weights and threshold. */
export const SaveArchetypeSchema = z
	.object({
		formatId: z.string().min(1),
		name: z.string().trim().min(1).max(40),
		description: z.string().trim().max(500).default(''),
		tagThreshold: z.number().int().min(1).max(120),
		species: z
			.array(
				z.object({
					speciesId: z.string().trim().min(1).max(60),
					weight: z.number().int().min(1).max(10),
				})
			)
			.min(1)
			.max(ARCHETYPE_MAX_SPECIES)
			.refine(
				(list) => new Set(list.map((entry) => entry.speciesId)).size === list.length,
				'A Pokémon can be in an archetype once'
			),
		/** Create a preset every user has; admins only. Ignored when editing. */
		preset: z.boolean().default(false),
	})
	.refine(
		(input) => input.species.reduce((total, { weight }) => total + weight, 0) >= input.tagThreshold,
		{ message: 'Its Pokémon cannot reach the threshold', path: ['tagThreshold'] }
	);

export type SaveArchetype = z.infer<typeof SaveArchetypeSchema>;
