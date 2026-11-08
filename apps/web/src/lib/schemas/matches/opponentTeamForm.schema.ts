import { STAT_POINT_LIMITS } from '@focus-sash/calc';
import { z } from 'zod';

/** A Pokémon as the form shows it. */
const MonSchema = z.object({
	speciesId: z.string(),
	name: z.string(),
	spriteId: z.string().nullable(),
});

/** A Pokémon's Stat Points; a draft from before they were on the form has none. */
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
	.length(6)
	.superRefine((slots, context) => {
		slots.forEach(({ evs }, slot) => {
			const used = Object.values(evs ?? {}).reduce((total, value) => total + value, 0);
			if (used > STAT_POINT_LIMITS.total) {
				context.addIssue({
					code: 'custom',
					path: [slot, 'evs'],
					message: `At most ${STAT_POINT_LIMITS.total} Stat Points`,
				});
			}
		});
	});

export type OpponentTeamFormValues = z.infer<typeof OpponentTeamFormSchema>;
