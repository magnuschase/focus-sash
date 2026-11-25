import { sql } from 'drizzle-orm';
import type { Operation } from 'fast-json-patch';
import {
	boolean,
	check,
	foreignKey,
	index,
	integer,
	jsonb,
	pgEnum,
	pgTable,
	primaryKey,
	smallint,
	text,
	timestamp,
	unique,
	uniqueIndex,
	uuid,
} from 'drizzle-orm/pg-core';
import { user } from './auth';
import { formats, species } from './dex';
import { replays } from './imports';
import { teams, type StatSpread } from './teams';
import { tournaments } from './tournaments';
import type { IMatchSnapshot } from '../matches/MatchSnapshot.interface';
import type { ISourceState } from '../matches/SourceState.interface';

export const matchSourceEnum = pgEnum('match_source', [
	'SHOWDOWN',
	'CHAMPIONS_MANUAL',
	'LIMITLESS',
	'POKEDATA',
]);

/** Result of a game, or of a match once its games decide it. */
export const matchResultEnum = pgEnum('match_result', ['WIN', 'LOSS', 'TIE']);

export const pickSideEnum = pgEnum('pick_side', ['SELF', 'OPPONENT']);

export const revisionSourceEnum = pgEnum('revision_source', ['USER', 'IMPORT', 'SYNC']);

/** A Bo1 game or a Bo3 set against one opponent: the user's notes on it. */
export const matches = pgTable(
	'matches',
	{
		id: uuid().primaryKey().defaultRandom(),
		userId: text()
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		/** A team with matches is deleted with them only when the user asks (business rule 6). */
		teamId: uuid()
			.notNull()
			.references(() => teams.id, { onDelete: 'restrict' }),
		formatId: text()
			.notNull()
			.references(() => formats.id, { onDelete: 'restrict' }),
		source: matchSourceEnum().notNull(),
		opponentName: text().notNull(),
		/** e.g. "Swiss R3" or "Top 8"; null for ladder games. */
		roundLabel: text(),
		bestOf: smallint().notNull(),
		/** Derived from the games; null until they decide the match. */
		result: matchResultEnum(),
		playedAt: timestamp({ withTimezone: true }).notNull(),
		/** Free-form notes: key calcs, turn flow, speed tiers. */
		notes: text().notNull().default(''),
		/**
		 * The user filed the match under its team themselves (moved or kept it there), so it counts
		 * for that team even when its six in team preview is another one.
		 */
		filedByUser: boolean().notNull().default(false),
		/** The tournament round it was imported from (with `tournamentRoundKey`). */
		tournamentId: uuid().references(() => tournaments.id, { onDelete: 'restrict' }),
		/** The round in its tournament, e.g. "3" or "7:T8-3" for a top cut match. */
		tournamentRoundKey: text(),
		/** What its source (a Limitless round) said last of the fields it owns: the sync's baseline. */
		sourceState: jsonb().$type<ISourceState>(),
		/** What the source says now where the user changed those fields, for them to take or keep. */
		sourceProposal: jsonb().$type<ISourceState>(),
		/** Optimistic locking: every change bumps it and stores a revision. */
		version: integer().notNull().default(1),
		createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
		updatedAt: timestamp({ withTimezone: true })
			.notNull()
			.defaultNow()
			.$onUpdate(() => new Date()),
	},
	(table) => [
		index().on(table.userId, table.playedAt),
		index().on(table.teamId),
		// Target of the games' (match_id, user_id) foreign key.
		unique('matches_id_user_unique').on(table.id, table.userId),
		check('matches_best_of', sql`${table.bestOf} in (1, 3)`),
		check('matches_version_positive', sql`${table.version} > 0`),
		// A tournament round is imported once per user.
		uniqueIndex('matches_user_tournament_round_unique')
			.on(table.userId, table.tournamentId, table.tournamentRoundKey)
			.where(sql`${table.tournamentId} is not null`),
		check(
			'matches_tournament_round_together',
			sql`(${table.tournamentId} is null) = (${table.tournamentRoundKey} is null)`
		),
		check(
			'matches_opponent_name_length',
			sql`char_length(${table.opponentName}) between 1 and 100`
		),
	]
);

/** The opponent's six as far as it is known (team preview, open team sheet or the user's notes). */
export const opponentTeamMembers = pgTable(
	'opponent_team_members',
	{
		matchId: uuid()
			.notNull()
			.references(() => matches.id, { onDelete: 'cascade' }),
		slot: smallint().notNull(),
		speciesId: text()
			.notNull()
			.references(() => species.id, { onDelete: 'restrict' }),
		item: text(),
		ability: text(),
		nature: text(),
		/** In Champions, its Stat Points. */
		evs: jsonb().$type<StatSpread>(),
		moves: text()
			.array()
			.notNull()
			.default(sql`'{}'::text[]`),
	},
	(table) => [
		primaryKey({ columns: [table.matchId, table.slot] }),
		uniqueIndex('opponent_team_members_match_species_unique').on(table.matchId, table.speciesId),
		check('opponent_team_members_slot_range', sql`${table.slot} between 1 and 6`),
		check(
			'opponent_team_members_moves_max_4',
			sql`coalesce(array_length(${table.moves}, 1), 0) <= 4`
		),
	]
);

export const games = pgTable(
	'games',
	{
		id: uuid().primaryKey().defaultRandom(),
		matchId: uuid().notNull(),
		/** Copied from the match (kept equal by the foreign key) so a replay is imported once per user. */
		userId: text().notNull(),
		gameNumber: smallint().notNull(),
		result: matchResultEnum(),
		replayId: text().references(() => replays.id, { onDelete: 'set null' }),
		/** A recording of the game the user linked, e.g. on YouTube (for games without a replay). */
		videoUrl: text(),
		playedAt: timestamp({ withTimezone: true }),
		notes: text().notNull().default(''),
		/** When the user marked the game as gone through (e.g. its replay watched again). */
		reviewedAt: timestamp({ withTimezone: true }),
		createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	},
	(table) => [
		foreignKey({
			columns: [table.matchId, table.userId],
			foreignColumns: [matches.id, matches.userId],
		}).onDelete('cascade'),
		uniqueIndex('games_match_number_unique').on(table.matchId, table.gameNumber),
		uniqueIndex('games_user_replay_unique').on(table.userId, table.replayId),
		check('games_number_range', sql`${table.gameNumber} between 1 and 3`),
		check(
			'games_video_url_length',
			sql`${table.videoUrl} is null or char_length(${table.videoUrl}) between 1 and 500`
		),
	]
);

/** The four Pokémon each side brought to a game, in order: 1–2 lead, 3–4 back. */
export const gamePicks = pgTable(
	'game_picks',
	{
		gameId: uuid()
			.notNull()
			.references(() => games.id, { onDelete: 'cascade' }),
		side: pickSideEnum().notNull(),
		pickOrder: smallint().notNull(),
		speciesId: text()
			.notNull()
			.references(() => species.id, { onDelete: 'restrict' }),
		megaEvolved: boolean().notNull().default(false),
		/** Turn of the mega evolution, when known. */
		megaTurn: smallint(),
	},
	(table) => [
		primaryKey({ columns: [table.gameId, table.side, table.pickOrder] }),
		uniqueIndex('game_picks_game_side_species_unique').on(
			table.gameId,
			table.side,
			table.speciesId
		),
		// Regulation M-C: one mega evolution per side per game.
		uniqueIndex('game_picks_one_mega_per_side')
			.on(table.gameId, table.side)
			.where(sql`${table.megaEvolved}`),
		check('game_picks_order_range', sql`${table.pickOrder} between 1 and 4`),
		check(
			'game_picks_mega_turn',
			sql`${table.megaTurn} is null or (${table.megaEvolved} and ${table.megaTurn} > 0)`
		),
	]
);

/** Change history of a match: the whole aggregate after each change, plus a JSON Patch from the previous one. */
export const matchRevisions = pgTable(
	'match_revisions',
	{
		matchId: uuid()
			.notNull()
			.references(() => matches.id, { onDelete: 'cascade' }),
		/** The match version this change produced. */
		revision: integer().notNull(),
		source: revisionSourceEnum().notNull(),
		authorId: text().references(() => user.id, { onDelete: 'set null' }),
		snapshot: jsonb().$type<IMatchSnapshot>().notNull(),
		/** RFC 6902 operations from the previous revision; null for the first one. */
		diff: jsonb().$type<Operation[]>(),
		createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	},
	(table) => [
		primaryKey({ columns: [table.matchId, table.revision] }),
		check('match_revisions_revision_positive', sql`${table.revision} > 0`),
	]
);
