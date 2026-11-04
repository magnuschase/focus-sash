import { z } from 'zod';

/** A Pokémon as the form shows it. */
const MonSchema = z.object({
	speciesId: z.string(),
	name: z.string(),
	spriteId: z.string().nullable(),
});

/** An opponent's six in a form: six slots, each with its set, empty where unknown. */
export const OpponentTeamFormSchema = z
	.array(
		z.object({
			mon: MonSchema.nullable(),
			item: z.string(),
			ability: z.string(),
			nature: z.string(),
			/** Four slots, empty where unknown. */
			moves: z.array(z.string()).length(4),
		})
	)
	.length(6);

export type OpponentTeamFormValues = z.infer<typeof OpponentTeamFormSchema>;
