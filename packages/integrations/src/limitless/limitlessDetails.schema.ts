import { z } from 'zod';
import { LimitlessTournamentSchema } from './limitlessTournament.schema';

/** A phase of a tournament, e.g. six rounds of Bo3 Swiss, then a single-elimination top cut. */
export const LimitlessPhaseSchema = z.object({
	phase: z.number().int(),
	/** e.g. "SWISS", "SINGLE_BRACKET". */
	type: z.string(),
	rounds: z.number().int().nonnegative(),
	/** "BO1", "BO3" or "BO5". */
	mode: z.string(),
});

/** A tournament's details (`GET /tournaments/{id}/details`). */
export const LimitlessDetailsSchema = LimitlessTournamentSchema.extend({
	organizer: z
		.object({ id: z.number().int(), name: z.string() })
		.nullable()
		.optional()
		.default(null),
	/** Whether players submitted team sheets (the standings hold them). */
	decklists: z.boolean().optional().default(false),
	isOnline: z.boolean().optional().default(true),
	phases: z.array(LimitlessPhaseSchema).default([]),
});

export type LimitlessPhase = z.infer<typeof LimitlessPhaseSchema>;
export type LimitlessDetails = z.infer<typeof LimitlessDetailsSchema>;
