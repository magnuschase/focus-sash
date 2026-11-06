import { z } from 'zod';
import { BooleanQuerySchema } from '../common/booleanQuery.schema';

/** DELETE /teams/:id: a team with matches goes only with them, when asked for. */
export const DeleteTeamQuerySchema = z.object({
	withMatches: BooleanQuerySchema.default(false),
});

export type DeleteTeamQuery = z.infer<typeof DeleteTeamQuerySchema>;
