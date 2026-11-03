import { z } from 'zod';

/** What sorting the user's imported matches into teams did. */
export const SortMatchesResultSchema = z.object({
	/** Bo3 sets that were spread over several matches and are one match again. */
	merged: z.number().int(),
	/** Matches moved to the team whose six matches their team preview. */
	moved: z.number().int(),
	/** Matches already under that team. */
	unchanged: z.number().int(),
	/** Matches whose six matches none of the user's teams; they stay where they are. */
	unmatched: z.number().int(),
	/** Where those are, to look at them team by team. */
	unmatchedByTeam: z.array(z.object({ teamId: z.uuid(), matches: z.number().int() })),
});

export type SortMatchesResult = z.infer<typeof SortMatchesResultSchema>;
