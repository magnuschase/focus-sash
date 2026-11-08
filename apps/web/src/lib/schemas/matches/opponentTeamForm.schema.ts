import { z } from 'zod';

/** A Pokémon as the form shows it. */
const MonSchema = z.object({
	speciesId: z.string(),
	name: z.string(),
	spriteId: z.string().nullable(),
});

/** A Pokémon's Stat Points; only the planner's form has them. */
const StatPointsSchema = z.object({
	hp: z.number(),
	atk: z.number(),
	def: z.number(),
	spa: z.number(),
	spd: z.number(),
	spe: z.number(),
});

/** An opponent's six in a form: six slots, each with its set, empty where unknown. */
export const OpponentTeamFormSchema = z
	.array(
		z.object({
			mon: MonSchema.nullable(),
			item: z.string(),
			ability: z.string(),
			nature: z.string(),
			evs: StatPointsSchema.optional(),
			/** Four slots, empty where unknown. */
			moves: z.array(z.string()).length(4),
		})
	)
	.length(6);

export type OpponentTeamFormValues = z.infer<typeof OpponentTeamFormSchema>;
