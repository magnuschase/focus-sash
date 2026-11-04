import { z } from 'zod';

/** A new order for a team's planner: every one of its planned opponents, each once. */
export const ReorderPlannedOpponentsSchema = z.object({
	teamId: z.uuid(),
	ids: z.array(z.uuid()).min(1).max(200),
});

export type ReorderPlannedOpponents = z.infer<typeof ReorderPlannedOpponentsSchema>;
