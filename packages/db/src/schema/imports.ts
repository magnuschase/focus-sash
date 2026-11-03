import type { RawGame } from '@focus-sash/pasrs';
import { sql } from 'drizzle-orm';
import {
	check,
	index,
	integer,
	jsonb,
	pgEnum,
	pgTable,
	smallint,
	text,
	timestamp,
	uniqueIndex,
	uuid,
} from 'drizzle-orm/pg-core';
import { user } from './auth';
import { teams } from './teams';

/**
 * Global cache of downloaded Showdown replays, shared by every user who imports the same battle.
 * Users only reach a replay through their own games.
 */
export const replays = pgTable(
	'replays',
	{
		/** Showdown replay id without the private-replay password, e.g. "gen9championsvgc2026regmc-2412345678". */
		id: text().primaryKey(),
		/** Showdown format id, e.g. "gen9championsvgc2026regmcbo3". */
		formatId: text().notNull(),
		players: text().array().notNull(),
		uploadedAt: timestamp({ withTimezone: true }).notNull(),
		rating: integer(),
		/** Set for private replays: their URL is `<id>-<password>pw`. */
		password: text(),
		log: text().notNull(),
		/** PASRS parser output (team preview, leads, picks, megas, Bo3 position). */
		raw: jsonb().$type<RawGame>().notNull(),
		/** Showdown's id of the whole Bo3 set (every game links to it); null for Bo1 games. */
		bestOfSetId: text(),
		/** Lets a parser fix re-derive `raw` from `log` for older rows. */
		parserVersion: smallint().notNull(),
		createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	},
	(table) => [index().on(table.uploadedAt), index().on(table.bestOfSetId)]
);

export const importJobKindEnum = pgEnum('import_job_kind', ['SHOWDOWN_REPLAYS', 'SHOWDOWN_USER']);

export const importJobStatusEnum = pgEnum('import_job_status', [
	'QUEUED',
	'RUNNING',
	'SUCCEEDED',
	'FAILED',
]);

/** What the user asked to import: replay links, or every replay of a Showdown name in a format. */
export type ImportJobPayload = { urls: string[] } | { username: string; formatId: string };

/** One replay the job could not import, e.g. { target: "<url>", code: "NOT_YOUR_REPLAY", … }. */
export interface IImportJobError {
	target: string;
	code: string;
	message: string;
}

/** A replay import run by the worker; progress is streamed to the browser while it runs. */
export const importJobs = pgTable(
	'import_jobs',
	{
		id: uuid().primaryKey().defaultRandom(),
		userId: text()
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		/** Team the imported games are filed under. */
		teamId: uuid()
			.notNull()
			.references(() => teams.id, { onDelete: 'cascade' }),
		kind: importJobKindEnum().notNull(),
		status: importJobStatusEnum().notNull().default('QUEUED'),
		payload: jsonb().$type<ImportJobPayload>().notNull(),
		/** Replays found; grows while a username search pages through results. */
		total: integer().notNull().default(0),
		processed: integer().notNull().default(0),
		imported: integer().notNull().default(0),
		/** Replays the user had already imported. */
		skipped: integer().notNull().default(0),
		errors: jsonb()
			.$type<IImportJobError[]>()
			.notNull()
			.default(sql`'[]'::jsonb`),
		createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
		startedAt: timestamp({ withTimezone: true }),
		finishedAt: timestamp({ withTimezone: true }),
	},
	(table) => [
		index().on(table.userId, table.createdAt),
		// One import at a time per user: a second one waits until the first has finished.
		uniqueIndex('import_jobs_one_unfinished_per_user')
			.on(table.userId)
			.where(sql`${table.status} in ('QUEUED', 'RUNNING')`),
		check(
			'import_jobs_counts_non_negative',
			sql`least(${table.total}, ${table.processed}, ${table.imported}, ${table.skipped}) >= 0`
		),
	]
);
