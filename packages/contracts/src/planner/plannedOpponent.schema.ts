import { z } from 'zod';
import { StatsMonSchema } from '../analytics/statsMon.schema';
import { ARCHETYPE_TAG_SOURCE } from '../archetypes/ArchetypeTagSource.enum';
import { WinRecordSchema } from '../analytics/winRecord.schema';
import { createPageSchema } from '../common/pagination.schema';
import { MATCH_RESULT } from '../matches/MatchResult.enum';
import { StatSpreadSchema } from '../teams/statSpread.schema';
import { MATCH_CONFIDENCE } from './MatchConfidence.enum';
import { PLANNED_OPPONENT_SOURCE } from './PlannedOpponentSource.enum';
import { PALETTE_COLOR } from '../common/PaletteColor.enum';

/** A match of the team's played against a planned opponent, as far as its opponent team tells. */
export const PlannedMatchSchema = z.object({
	id: z.uuid(),
	opponentName: z.string(),
	playedAt: z.iso.datetime(),
	bestOf: z.number().int(),
	result: z.enum(MATCH_RESULT).nullable(),
	/** Games won and lost, e.g. 2–1. */
	score: z.object({ wins: z.number().int(), losses: z.number().int() }),
	confidence: z.enum(MATCH_CONFIDENCE),
	/** How many of the six the two teams have in common. */
	shared: z.number().int(),
	/** Showdown replays of its games, in game order; games without one are left out. */
	replays: z.array(z.object({ gameNumber: z.number().int(), url: z.string() })),
});

/** An opposing team the user prepares a team for, with the plans and the games against it. */
export const PlannedOpponentSchema = z.object({
	id: z.uuid(),
	teamId: z.uuid(),
	name: z.string(),
	notes: z.string(),
	/** Tints its card; none by default. */
	color: z.enum(PALETTE_COLOR).nullable(),
	source: z.enum(PLANNED_OPPONENT_SOURCE),
	sourceMatchId: z.uuid().nullable(),
	/** The pokepast.es link its six was imported from. */
	pasteUrl: z.string().nullable(),
	/** Its place in the planner, from 0. */
	position: z.number().int(),
	version: z.number().int(),
	/** In team preview order, with what is known of each set. */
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
	plans: z.array(
		z.object({
			id: z.uuid(),
			leads: z.array(StatsMonSchema),
			back: z.array(StatsMonSchema),
			notes: z.string(),
			/** Replays and videos of the matchup, each with what to look at in it. */
			links: z.array(z.object({ url: z.string(), note: z.string() })),
		})
	),
	/**
	 * Its tags: the archetypes its six fits (business rule 7) but those the user took off, and
	 * those the user gave it.
	 */
	archetypes: z.array(
		z.object({
			id: z.uuid(),
			name: z.string(),
			color: z.enum(PALETTE_COLOR).nullable(),
			assignedBy: z.enum(ARCHETYPE_TAG_SOURCE),
		})
	),
	/** The record of the games of the confirmed and of the possible matches. */
	games: z.object({ confirmed: WinRecordSchema, possible: WinRecordSchema }),
	/** Confirmed and possible matches, latest first. */
	matches: z.array(PlannedMatchSchema),
	updatedAt: z.iso.datetime(),
});

export const PlannedOpponentPageSchema = createPageSchema(PlannedOpponentSchema);

export type PlannedMatch = z.infer<typeof PlannedMatchSchema>;
export type PlannedOpponent = z.infer<typeof PlannedOpponentSchema>;
export type PlannedOpponentPage = z.infer<typeof PlannedOpponentPageSchema>;
