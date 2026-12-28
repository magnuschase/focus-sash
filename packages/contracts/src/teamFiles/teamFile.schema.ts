import { z } from 'zod';
import { HttpUrlSchema } from '../common/httpUrl.schema';
import {
	ARCHETYPE_MAX_FORMATS,
	ARCHETYPE_MAX_GROUPS,
	ARCHETYPE_MAX_SPECIES,
} from '../archetypes/saveArchetype.schema';
import { PLAYER_PLATFORM } from '../aliases/PlayerPlatform.enum';
import { GamePickInputSchema } from '../matches/gamePickInput.schema';
import { MATCH_RESULT } from '../matches/MatchResult.enum';
import { MATCH_SOURCE } from '../matches/MatchSource.enum';
import { OpponentMemberInputSchema } from '../matches/opponentMemberInput.schema';
import { MatchupPlanInputSchema } from '../planner/matchupPlanInput.schema';
import { PLANNED_OPPONENT_SOURCE } from '../planner/PlannedOpponentSource.enum';
import { PALETTE_COLOR } from '../common/PaletteColor.enum';
import { TOURNAMENT_SOURCE } from '../tournaments/TournamentSource.enum';

/** Identifies the format of the file, so an import can tell it from another app's. */
export const TEAM_FILE_KIND = 'focus-sash.team';
export const TEAM_FILE_VERSION = 1;

const SpeciesIdSchema = z.string().trim().min(1).max(60);
/** Limitless's 24 hex digits, or Pokedata's number. */
const TournamentIdSchema = z.string().regex(/^(?:[0-9a-f]{24}|\d{1,20})$/i);

/**
 * What the tournament's site said of a round last, before what the user changed in it: the result
 * of an official round whose games are not noted, and what a later sync compares with.
 */
const SourceStateSchema = z.object({
	opponentName: z.string().max(100),
	roundLabel: z.string().max(100).nullable(),
	bestOf: z.union([z.literal(1), z.literal(3)]),
	result: z.enum(MATCH_RESULT).nullable(),
	games: z.array(z.enum(MATCH_RESULT).nullable()).max(3),
	opponentTeam: z
		.array(
			z.object({
				speciesId: SpeciesIdSchema,
				item: z.string().max(60).nullable(),
				ability: z.string().max(60).nullable(),
				nature: z.string().max(30).nullable(),
				moves: z.array(z.string().max(40)).max(4),
			})
		)
		.max(6),
});

/**
 * A team with everything noted about it, as Focus Sash exports and imports it: its paste, the
 * user's names, the user's own archetypes that apply to its format, every match filed under it (from every
 * source, with sets, games, picks, megas, notes and tags), the tournaments its rounds
 * come from and its planned opponents. Matches point at each other by `ref`.
 */
export const TeamFileSchema = z.object({
	kind: z.literal(TEAM_FILE_KIND),
	version: z.literal(TEAM_FILE_VERSION),
	exportedAt: z.iso.datetime(),
	team: z.object({
		name: z.string().trim().min(1).max(60),
		formatId: z.string().min(1),
		pasteUrl: z.string().max(200).nullable(),
		pasteText: z.string().min(1).max(10_000),
	}),
	aliases: z
		.array(
			z.object({ platform: z.enum(PLAYER_PLATFORM), handle: z.string().trim().min(1).max(50) })
		)
		.max(50),
	archetypes: z
		.array(
			z.object({
				name: z.string().trim().min(1).max(40),
				description: z.string().max(500),
				/**
				 * The formats it is restricted to; none for every format. Missing in files written before
				 * an archetype could apply to more than the team's.
				 */
				formatIds: z.array(z.string().min(1).max(100)).max(ARCHETYPE_MAX_FORMATS).default([]),
				/** Missing in files written before archetypes had colours. */
				color: z.enum(PALETTE_COLOR).nullable().default(null),
				tagThreshold: z.number().int().min(1).max(120).nullable(),
				groups: z
					.array(
						z.object({
							speciesIds: z.array(SpeciesIdSchema).min(1).max(ARCHETYPE_MAX_SPECIES),
							weight: z.number().int().min(1).max(10),
							required: z.boolean(),
						})
					)
					.max(ARCHETYPE_MAX_GROUPS),
			})
		)
		.max(200),
	tournaments: z
		.array(
			z.object({
				source: z.enum(TOURNAMENT_SOURCE),
				externalId: TournamentIdSchema,
				name: z.string().min(1).max(200),
				startsAt: z.iso.datetime(),
				players: z.number().int().min(0),
				organizer: z.string().max(200).nullable(),
				phases: z
					.array(
						z.object({
							phase: z.number().int(),
							type: z.string().max(40),
							rounds: z.number().int(),
							mode: z.string().max(20),
						})
					)
					.max(10),
				finishedAt: z.iso.datetime().nullable(),
				/** The user's run in it with this team, when they imported it as theirs. */
				entry: z
					.object({
						player: z.string().min(1).max(100),
						playerName: z.string().min(1).max(100),
						placing: z.number().int().nullable(),
						wins: z.number().int().min(0),
						losses: z.number().int().min(0),
						ties: z.number().int().min(0),
						droppedRound: z.number().int().nullable(),
					})
					.nullable(),
			})
		)
		.max(500),
	matches: z
		.array(
			z.object({
				/** The match's id in the exporting app, for planned opponents taken from it. */
				ref: z.string().min(1).max(100),
				source: z.enum(MATCH_SOURCE),
				opponentName: z.string().trim().min(1).max(100),
				roundLabel: z.string().trim().min(1).max(100).nullable(),
				bestOf: z.union([z.literal(1), z.literal(3)]),
				playedAt: z.iso.datetime(),
				notes: z.string().max(20_000),
				/** Kept in the team by the user although its six fits another team or none. */
				filedByUser: z.boolean(),
				opponentTeam: z.array(OpponentMemberInputSchema).max(6),
				games: z
					.array(
						z.object({
							gameNumber: z.number().int().min(1).max(3),
							result: z.enum(MATCH_RESULT).nullable(),
							playedAt: z.iso.datetime().nullable(),
							notes: z.string().max(10_000),
							/** The Showdown replay it was imported from. */
							replayUrl: z.string().max(300).nullable(),
							/** A recording of it; missing in files written before games had one. */
							videoUrl: HttpUrlSchema.nullable().default(null),
							/** When it was marked as reviewed; missing in files written before it was exported. */
							reviewedAt: z.iso.datetime().nullable().default(null),
							picks: z.array(GamePickInputSchema).max(4),
							opponentPicks: z.array(GamePickInputSchema).max(4),
						})
					)
					.min(1)
					.max(3),
				/** Tags given by hand, by archetype name; `hidden` for one the user took off. */
				tags: z
					.array(z.object({ name: z.string().trim().min(1).max(40), hidden: z.boolean() }))
					.max(50),
				/** The tournament round it was imported from. */
				tournament: z
					.object({
						externalId: TournamentIdSchema,
						roundKey: z.string().min(1).max(40),
					})
					.nullable(),
				/** Missing in files written before it was exported. */
				sourceState: SourceStateSchema.nullable().default(null),
			})
		)
		.max(5000),
	plannedOpponents: z
		.array(
			z.object({
				name: z.string().trim().min(1).max(60),
				notes: z.string().max(20_000),
				/** Missing in files written before planned teams had colours. */
				color: z.enum(PALETTE_COLOR).nullable().default(null),
				source: z.enum(PLANNED_OPPONENT_SOURCE),
				pasteUrl: z.string().max(200).nullable(),
				/** The `ref` of the match its six was taken from. */
				sourceMatchRef: z.string().max(100).nullable(),
				opponentTeam: z.array(OpponentMemberInputSchema).min(1).max(6),
				plans: z.array(MatchupPlanInputSchema).max(10),
				/**
				 * Tags given by hand, by archetype name; `hidden` for one the user took off. Missing in
				 * files written before planned teams could be tagged by hand.
				 */
				tags: z
					.array(z.object({ name: z.string().trim().min(1).max(40), hidden: z.boolean() }))
					.max(50)
					.default([]),
			})
		)
		.max(500),
});

export type TeamFile = z.infer<typeof TeamFileSchema>;
export type TeamFileInput = z.input<typeof TeamFileSchema>;
