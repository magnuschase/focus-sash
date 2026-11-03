import { z } from 'zod';
import { StatsMonSchema } from '../analytics/statsMon.schema';
import { MATCH_RESULT } from './MatchResult.enum';
import { MatchSchema } from './match.schema';
import { PickMonSchema } from './pickMon.schema';

const DetailPickSchema = PickMonSchema.extend({
	/** The turn it mega evolved, when known. */
	megaTurn: z.number().int().nullable(),
});

/** A match with everything its notes hold, to read or edit it. */
export const MatchDetailSchema = MatchSchema.extend({
	/** The opponent's six in team preview order, with what is known of each set. */
	opponentTeam: z.array(
		z.object({
			mon: StatsMonSchema,
			item: z.string().nullable(),
			ability: z.string().nullable(),
			nature: z.string().nullable(),
			moves: z.array(z.string()),
		})
	),
	games: z.array(
		z.object({
			id: z.uuid(),
			gameNumber: z.number().int(),
			result: z.enum(MATCH_RESULT).nullable(),
			notes: z.string(),
			replayUrl: z.string().nullable(),
			picks: z.array(DetailPickSchema),
			opponentPicks: z.array(DetailPickSchema),
		})
	),
});

export type MatchDetail = z.infer<typeof MatchDetailSchema>;
