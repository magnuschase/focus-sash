import { z } from 'zod';
import { HttpUrlSchema } from '../common/httpUrl.schema';

/**
 * A link kept with a plan: a replay or a video of the matchup, the user's or anyone's (a Showdown
 * replay, a recording on YouTube), with what to look at in it.
 */
export const PlanLinkSchema = z.object({
	url: HttpUrlSchema,
	note: z.string().trim().max(200).default(''),
});

export type PlanLink = z.infer<typeof PlanLinkSchema>;
