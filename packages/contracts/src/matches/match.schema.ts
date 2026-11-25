import { z } from 'zod';
import { StatsMonSchema } from '../analytics/statsMon.schema';
import { createPageSchema } from '../common/pagination.schema';
import { MATCH_RESULT } from './MatchResult.enum';
import { MATCH_SOURCE } from './MatchSource.enum';
import { MatchTagSchema } from './matchTag.schema';
import { PickMonSchema } from './pickMon.schema';
import { TEAM_FIT } from './TeamFit.enum';

/** A Bo1 game or a Bo3 set against one opponent, with its games. */
export const MatchSchema = z.object({
	id: z.uuid(),
	teamId: z.uuid(),
	formatId: z.string(),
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
	/** How the user's six in team preview fits their teams; null without a replay to tell. */
	fit: z.enum(TEAM_FIT).nullable(),
	/** The team that six belongs to when it is another one. */
	fitTeamId: z.uuid().nullable(),
	/** The user's six as team preview showed it; empty without a replay. */
	playerSix: z.array(StatsMonSchema),
	opponentSix: z.array(StatsMonSchema),
	/** The archetypes its opponent team is tagged with. */
	tags: z.array(MatchTagSchema),
	games: z.array(
		z.object({
			id: z.uuid(),
			gameNumber: z.number().int(),
			result: z.enum(MATCH_RESULT).nullable(),
			replayUrl: z.string().nullable(),
			/** A recording of the game the user linked, e.g. on YouTube. */
			videoUrl: z.string().nullable(),
			picks: z.array(PickMonSchema),
			opponentPicks: z.array(PickMonSchema),
		})
	),
});

export const MatchPageSchema = createPageSchema(MatchSchema);

export type Match = z.infer<typeof MatchSchema>;
export type MatchPage = z.infer<typeof MatchPageSchema>;
