import { z } from 'zod';
import { StatsMonSchema } from '../analytics/statsMon.schema';
import { createPageSchema } from '../common/pagination.schema';
import { MATCH_RESULT } from './MatchResult.enum';
import { MATCH_SOURCE } from './MatchSource.enum';
import { PickMonSchema } from './pickMon.schema';
import { TEAM_FIT } from './TeamFit.enum';

/** Ladder rating before and after a game; null where the replay does not say. */
export const EloChangeSchema = z.object({
	before: z.number().int().nullable(),
	after: z.number().int().nullable(),
});

/** One game of a team, from any source. */
export const PlayedGameSchema = z.object({
	id: z.uuid(),
	matchId: z.uuid(),
	source: z.enum(MATCH_SOURCE),
	opponentName: z.string(),
	bestOf: z.number().int(),
	/** 1–3 within a Bo3 set; 1 for a Bo1 game. */
	gameNumber: z.number().int(),
	result: z.enum(MATCH_RESULT).nullable(),
	playedAt: z.iso.datetime(),
	/** The Showdown replay; private replays keep their password. */
	replayUrl: z.string().nullable(),
	/** How the user's six in team preview fits their teams; null without a replay to tell. */
	fit: z.enum(TEAM_FIT).nullable(),
	/** The team that six belongs to when it is another one. */
	fitTeamId: z.uuid().nullable(),
	/** The user's six as team preview showed it; empty without a replay. */
	playerSix: z.array(StatsMonSchema),
	opponentSix: z.array(StatsMonSchema),
	picks: z.array(PickMonSchema),
	opponentPicks: z.array(PickMonSchema),
	/** Rated ladder games only. */
	elo: z.object({ self: EloChangeSchema, opponent: EloChangeSchema }).nullable(),
	notes: z.string(),
});

export const PlayedGamePageSchema = createPageSchema(PlayedGameSchema);

export type EloChange = z.infer<typeof EloChangeSchema>;
export type PlayedGame = z.infer<typeof PlayedGameSchema>;
export type PlayedGamePage = z.infer<typeof PlayedGamePageSchema>;
