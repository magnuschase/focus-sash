import { STAT_POINT_LIMITS } from '@focus-sash/calc';
import { z } from 'zod';

/** The stat alignment and Stat Points of one Pokémon of a team; an empty nature is none. */
export const MemberSetFormSchema = z.object({
	nature: z.string(),
	evs: z
		.object({
			hp: z.number(),
			atk: z.number(),
			def: z.number(),
			spa: z.number(),
			spd: z.number(),
			spe: z.number(),
		})
		.superRefine((points, context) => {
			const values = Object.values(points);
			// A paste from another game can have more than Champions allows.
			if (values.some((value) => value > STAT_POINT_LIMITS.perStat)) {
				context.addIssue({
					code: 'custom',
					message: `At most ${STAT_POINT_LIMITS.perStat} Stat Points in one stat`,
				});
			}
			if (values.reduce((total, value) => total + value, 0) > STAT_POINT_LIMITS.total) {
				context.addIssue({
					code: 'custom',
					message: `At most ${STAT_POINT_LIMITS.total} Stat Points in all`,
				});
			}
		}),
});

export type MemberSetFormValues = z.infer<typeof MemberSetFormSchema>;
