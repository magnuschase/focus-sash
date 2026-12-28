import { z } from 'zod';
import { PALETTE_COLOR } from '../common/PaletteColor.enum';

export const ARCHETYPE_MAX_GROUPS = 12;
export const ARCHETYPE_MAX_SPECIES = 24;
export const ARCHETYPE_MAX_FORMATS = 50;

/**
 * An archetype as created or edited: its name, rows of Pokémon with weights and threshold. A row
 * holds Pokémon doing the same job (e.g. the sun setters): a team with any of them scores the row's
 * weight once; a required row has to be on the team. Without Pokémon (and threshold) it is a tag
 * given by hand only.
 */
export const SaveArchetypeSchema = z
	.object({
		/** The formats it is restricted to; none for every format, those to come included. */
		formatIds: z.array(z.string().min(1).max(100)).max(ARCHETYPE_MAX_FORMATS).default([]),
		name: z.string().trim().min(1).max(40),
		description: z.string().trim().max(500).default(''),
		/** Tints its tags; none by default. */
		color: z.enum(PALETTE_COLOR).nullable().default(null),
		tagThreshold: z.number().int().min(1).max(120).nullable(),
		groups: z
			.array(
				z.object({
					speciesIds: z.array(z.string().trim().min(1).max(60)).min(1).max(ARCHETYPE_MAX_SPECIES),
					weight: z.number().int().min(1).max(10),
					required: z.boolean().default(false),
				})
			)
			.max(ARCHETYPE_MAX_GROUPS)
			.refine(
				(groups) => groups.flatMap((group) => group.speciesIds).length <= ARCHETYPE_MAX_SPECIES,
				`At most ${ARCHETYPE_MAX_SPECIES} Pokémon in all`
			)
			.refine((groups) => {
				const ids = groups.flatMap((group) => group.speciesIds);
				return new Set(ids).size === ids.length;
			}, 'A Pokémon can be in an archetype once'),
		/** Create a preset every user has; admins only. Ignored when editing. */
		preset: z.boolean().default(false),
	})
	.refine((input) => (input.groups.length === 0) === (input.tagThreshold === null), {
		message: 'An archetype with Pokémon needs a threshold, a tag by hand neither',
		path: ['tagThreshold'],
	})
	.refine(
		(input) =>
			input.tagThreshold === null ||
			input.groups.reduce((total, { weight }) => total + weight, 0) >= input.tagThreshold,
		{ message: 'Its rows cannot reach the threshold', path: ['tagThreshold'] }
	);

export type SaveArchetype = z.infer<typeof SaveArchetypeSchema>;
