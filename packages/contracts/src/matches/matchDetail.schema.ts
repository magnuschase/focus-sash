import { z } from 'zod';
import { StatSpreadSchema } from '../teams/statSpread.schema';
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
	/**
	 * Whether the opponent's sets hold more than the notes do, taken from the open team sheet of
	 * one of the match's replays; saving the notes keeps them.
	 */
	opponentSheetFromReplay: z.boolean(),
	/**
	 * For a Limitless round the user changed: what Limitless says now differs from their version,
	 * in words, for them to take Limitless's or keep theirs (business rule 3); null otherwise.
	 */
	sourceProposal: z.object({ changes: z.array(z.string()) }).nullable(),
	/** The opponent's six in team preview order, with what is known of each set. */
	opponentTeam: z.array(
		z.object({
			mon: StatsMonSchema,
			item: z.string().nullable(),
			ability: z.string().nullable(),
			nature: z.string().nullable(),
			/** In Champions, its Stat Points. */
			evs: StatSpreadSchema.nullable(),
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
			/** A recording of the game the user linked, e.g. on YouTube. */
			videoUrl: z.string().nullable(),
			picks: z.array(DetailPickSchema),
			opponentPicks: z.array(DetailPickSchema),
		})
	),
});

export type MatchDetail = z.infer<typeof MatchDetailSchema>;
