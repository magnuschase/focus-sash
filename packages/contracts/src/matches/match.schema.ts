import { z } from 'zod';
import { StatsMonSchema } from '../analytics/statsMon.schema';
import { createPageSchema } from '../common/pagination.schema';
import { MATCH_RESULT } from './MatchResult.enum';
import { MATCH_SOURCE } from './MatchSource.enum';
import { PickMonSchema } from './pickMon.schema';

/** A Bo1 game or a Bo3 set against one opponent, with its games. */
export const MatchSchema = z.object({
	id: z.uuid(),
	teamId: z.uuid(),
	source: z.enum(MATCH_SOURCE),
	opponentName: z.string(),
	/** e.g. "Swiss R3"; null for ladder games. */
	roundLabel: z.string().nullable(),
	bestOf: z.number().int(),
	result: z.enum(MATCH_RESULT).nullable(),
	/** Games won and lost, e.g. 2–1. */
	score: z.object({ wins: z.number().int(), losses: z.number().int() }),
	playedAt: z.iso.datetime(),
	notes: z.string(),
	version: z.number().int(),
	opponentSix: z.array(StatsMonSchema),
	games: z.array(
		z.object({
			id: z.uuid(),
			gameNumber: z.number().int(),
			result: z.enum(MATCH_RESULT).nullable(),
			replayUrl: z.string().nullable(),
			picks: z.array(PickMonSchema),
			opponentPicks: z.array(PickMonSchema),
		})
	),
});

export const MatchPageSchema = createPageSchema(MatchSchema);

export type Match = z.infer<typeof MatchSchema>;
export type MatchPage = z.infer<typeof MatchPageSchema>;
