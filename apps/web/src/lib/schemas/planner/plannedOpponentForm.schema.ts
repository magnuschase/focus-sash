import { STAT_POINT_LIMITS } from '@focus-sash/calc';
import { PALETTE_COLOR } from '@focus-sash/contracts';
import { z } from 'zod';
import { OpponentTeamFormSchema } from '../matches/opponentTeamForm.schema';

/** The most plans one opposing team can have. */
export const MAX_PLANS = 10;

/** A plan in the form: lead, lead, back, back as species ids, empty where none, and its notes. */
const PlanSchema = z.object({
	slots: z
		.array(z.string())
		.length(4)
		.refine((slots) => Boolean(slots[0] && slots[1]), 'Pick both leads'),
	notes: z.string().max(5000, 'At most 5,000 characters'),
});

/**
 * The planner form for an opposing team: its name, its six (each with its set), the plans against
 * it and notes. The API checks the plans again (`INVALID_PLAN`).
 */
export const PlannedOpponentFormSchema = z.object({
	name: z.string().trim().min(1, 'Name the team, e.g. the player or its archetype').max(60),
	notes: z.string().max(20_000),
	color: z.enum(PALETTE_COLOR).nullable(),
	opponentTeam: OpponentTeamFormSchema.superRefine((slots, context) => {
		if (!slots.some((slot) => slot.mon)) {
			context.addIssue({
				code: 'custom',
				path: [0, 'mon'],
				message: 'Add at least one Pokémon of their team',
			});
		}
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
	}),
	plans: z.array(PlanSchema).max(MAX_PLANS),
	/** The pokepast.es link the six was imported from, kept to share the team. */
	pasteUrl: z.string().nullable(),
});

export type PlannedOpponentFormValues = z.infer<typeof PlannedOpponentFormSchema>;
