import { z } from 'zod';
import { createArrayQuerySchema } from '../common/arrayQuery.schema';
import { MATCH_SOURCE } from '../matches/MatchSource.enum';

export const AnalyticsQuerySchema = z.object({
	teamId: z.uuid(),
	/** Only matches from these sources (`?source=SHOWDOWN&source=LIMITLESS`); all by default. */
	source: createArrayQuerySchema(z.enum(MATCH_SOURCE)).optional(),
});

export type AnalyticsQuery = z.infer<typeof AnalyticsQuerySchema>;
