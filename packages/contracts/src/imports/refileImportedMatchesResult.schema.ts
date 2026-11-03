import { z } from 'zod';

/** What sorting imported matches into teams did. */
export const RefileImportedMatchesResultSchema = z.object({
	/** Matches moved to the team whose six matches their team preview. */
	moved: z.number().int(),
	/** Matches already under that team. */
	unchanged: z.number().int(),
	/** Matches whose six matches none of the user's teams; they stay where they are. */
	unmatched: z.number().int(),
});

export type RefileImportedMatchesResult = z.infer<typeof RefileImportedMatchesResultSchema>;
