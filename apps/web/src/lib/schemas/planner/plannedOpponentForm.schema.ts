import { PALETTE_COLOR, PlanLinkSchema } from '@focus-sash/contracts';
import { z } from 'zod';
import { OpponentTeamFormSchema } from '../matches/opponentTeamForm.schema';

/** The most plans one opposing team can have. */
export const MAX_PLANS = 10;

/** The most replays and videos one plan can have. */
export const MAX_PLAN_LINKS = 10;

/** A replay or video of the matchup kept with a plan, and what to look at in it. */
const PlanLinkFormSchema = z.object({
	url: z.string().trim().min(1, 'Paste a link').pipe(PlanLinkSchema.shape.url),
	note: z.string().trim().max(200, 'At most 200 characters'),
});

/**
 * A plan in the form: lead, lead, back, back as species ids, empty where none, its notes, and the
 * replays and videos kept with it.
 */
const PlanSchema = z.object({
	slots: z
		.array(z.string())
		.length(4)
		.refine((slots) => Boolean(slots[0] && slots[1]), 'Pick both leads'),
	notes: z.string().max(5000, 'At most 5,000 characters'),
	links: z.array(PlanLinkFormSchema).max(MAX_PLAN_LINKS),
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
	}),
	plans: z.array(PlanSchema).max(MAX_PLANS),
	/** The pokepast.es link the six was imported from, kept to share the team. */
	pasteUrl: z.string().nullable(),
});

export type PlannedOpponentFormValues = z.infer<typeof PlannedOpponentFormSchema>;
