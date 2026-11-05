import { sql } from 'drizzle-orm';
import {
	boolean,
	check,
	index,
	integer,
	jsonb,
	pgEnum,
	pgTable,
	primaryKey,
	text,
	timestamp,
	uniqueIndex,
	uuid,
} from 'drizzle-orm/pg-core';
import { user } from './auth';
import { formats } from './dex';
import { teams } from './teams';

export const tournamentSourceEnum = pgEnum('tournament_source', ['LIMITLESS']);

/** A phase of a tournament as its source describes it, e.g. six rounds of Bo3 Swiss. */
export interface ITournamentPhase {
	phase: number;
	/** e.g. "SWISS", "SINGLE_BRACKET". */
	type: string;
	rounds: number;
	/** e.g. "BO3". */
	mode: string;
}

/** A tournament from another site (shared by every user who imports it). */
export const tournaments = pgTable(
	'tournaments',
	{
		id: uuid().primaryKey().defaultRandom(),
		source: tournamentSourceEnum().notNull(),
		/** Its id on the source, e.g. Limitless's. */
		externalId: text().notNull(),
		name: text().notNull(),
		formatId: text()
			.notNull()
			.references(() => formats.id, { onDelete: 'restrict' }),
		/** The start its organizer scheduled. */
		startsAt: timestamp({ withTimezone: true }).notNull(),
		players: integer().notNull().default(0),
		organizer: text(),
		url: text().notNull(),
		phases: jsonb().$type<ITournamentPhase[]>().notNull().default([]),
		/** When a sync first found it over; then it is not followed any more. */
		finishedAt: timestamp({ withTimezone: true }),
		syncedAt: timestamp({ withTimezone: true }),
		createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
		updatedAt: timestamp({ withTimezone: true })
			.notNull()
			.defaultNow()
			.$onUpdate(() => new Date()),
	},
	(table) => [
		uniqueIndex('tournaments_source_external_unique').on(table.source, table.externalId),
		index().on(table.startsAt),
	]
);

/**
 * A user's run in a tournament: the player they were, the team their rounds are filed under, how it
 * went, and whether new rounds are synced while it runs.
 */
export const tournamentEntries = pgTable(
	'tournament_entries',
	{
		userId: text()
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		tournamentId: uuid()
			.notNull()
			.references(() => tournaments.id, { onDelete: 'cascade' }),
		teamId: uuid()
			.notNull()
			.references(() => teams.id, { onDelete: 'cascade' }),
		/** The username that identifies the player on the source. */
		player: text().notNull(),
		/** The name the source shows for them. */
		playerName: text().notNull(),
		/** New rounds are imported every few minutes while the tournament runs (at most 3 at once). */
		followed: boolean().notNull().default(false),
		placing: integer(),
		wins: integer().notNull().default(0),
		losses: integer().notNull().default(0),
		ties: integer().notNull().default(0),
		/** The round they dropped in. */
		droppedRound: integer(),
		syncedAt: timestamp({ withTimezone: true }),
		createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	},
	(table) => [
		primaryKey({ columns: [table.userId, table.tournamentId] }),
		index().on(table.tournamentId),
		// Deleting a team finds its entries here instead of reading every entry.
		index().on(table.teamId),
		index('tournament_entries_followed_index')
			.on(table.userId)
			.where(sql`${table.followed}`),
		check(
			'tournament_entries_record_non_negative',
			sql`least(${table.wins}, ${table.losses}, ${table.ties}) >= 0`
		),
	]
);
