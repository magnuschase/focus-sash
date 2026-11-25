import { z } from 'zod';
import { PlanLinkSchema } from './planLink.schema';

const SpeciesIdSchema = z.string().trim().min(1).max(60);

/** A plan against an opposing team: two of the team's six to lead, at most two in the back. */
export const MatchupPlanInputSchema = z.object({
	leads: z.array(SpeciesIdSchema).length(2),
	back: z.array(SpeciesIdSchema).max(2).default([]),
	/** How the game should go: win conditions, what to watch out for, key calcs. */
	notes: z.string().max(5000).default(''),
	/** Replays and videos of the matchup, in order; missing in files written before plans had them. */
	links: z.array(PlanLinkSchema).max(10).default([]),
});

export type MatchupPlanInput = z.infer<typeof MatchupPlanInputSchema>;
