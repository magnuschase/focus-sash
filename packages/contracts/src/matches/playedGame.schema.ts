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

/** A move the user's side used in a game that is not in the team's paste. */
export const OffPasteMoveSchema = z.object({
	/** The Pokémon as the replay names it, with the team member's sprite. */
	mon: StatsMonSchema,
	move: z.string(),
	count: z.number().int(),
	/** False when the Pokémon is not on the team at all. */
	onTeam: z.boolean(),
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
	/** A recording of the game the user linked, e.g. on YouTube. */
	videoUrl: z.string().nullable(),
	/** How the user's six in team preview fits their teams; null without a replay to tell. */
	fit: z.enum(TEAM_FIT).nullable(),
	/** The team that six belongs to when it is another one. */
	fitTeamId: z.uuid().nullable(),
	/** The user's six as team preview showed it; empty without a replay. */
	playerSix: z.array(StatsMonSchema),
	opponentSix: z.array(StatsMonSchema),
	picks: z.array(PickMonSchema),
	opponentPicks: z.array(PickMonSchema),
	/** From the replay log; empty without a replay. */
	offPasteMoves: z.array(OffPasteMoveSchema),
	/** Rated ladder games only. */
	elo: z.object({ self: EloChangeSchema, opponent: EloChangeSchema }).nullable(),
	notes: z.string(),
	/** When the user marked it as gone through; null until then. */
	reviewedAt: z.iso.datetime().nullable(),
});

export const PlayedGamePageSchema = createPageSchema(PlayedGameSchema);

export type EloChange = z.infer<typeof EloChangeSchema>;
export type OffPasteMove = z.infer<typeof OffPasteMoveSchema>;
export type PlayedGame = z.infer<typeof PlayedGameSchema>;
export type PlayedGamePage = z.infer<typeof PlayedGamePageSchema>;
