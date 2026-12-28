import type { RawGame } from '@focus-sash/pasrs';
import { sql } from 'drizzle-orm';
import {
	check,
	index,
	integer,
	jsonb,
	pgEnum,
	pgTable,
	primaryKey,
	smallint,
	text,
	timestamp,
	uniqueIndex,
	uuid,
} from 'drizzle-orm/pg-core';
import { user } from './auth';
import { teams, type StatSpread } from './teams';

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

export const importJobKindEnum = pgEnum('import_job_kind', [
	'SHOWDOWN_REPLAYS',
	'SHOWDOWN_USER',
	'LIMITLESS_TOURNAMENT',
]);

export const importJobStatusEnum = pgEnum('import_job_status', [
	'QUEUED',
	'RUNNING',
	'SUCCEEDED',
	'FAILED',
]);

export const importReplayStatusEnum = pgEnum('import_replay_status', [
	'PENDING',
	'IMPORTED',
	'SKIPPED',
	'FAILED',
]);

/** A username import: every replay of a Showdown name in a format. */
export interface IShowdownUserPayload {
	username: string;
	formatId: string;
}

/** A tournament import: the rounds of the user's entry of a tournament. */
export interface ITournamentImportPayload {
	tournamentId: string;
}

/** A set of the opponent's six as notes write it. */
export interface IImportedSet {
	speciesId: string;
	item: string | null;
	ability: string | null;
	nature: string | null;
	/** In Champions, its Stat Points. */
	evs?: StatSpread | null;
	moves: string[];
}

/** A Pokémon one side brought to a game, as a team file has it. */
export interface IFiledPick {
	speciesId: string;
	megaEvolved: boolean;
	megaTurn: number | null;
}

/** A game of a match in a team file. */
export interface IFiledGame {
	/** Its replay's link; null for a game added to the match by hand. */
	url: string | null;
	gameNumber: number;
	result: 'WIN' | 'LOSS' | 'TIE' | null;
	playedAt: string | null;
	notes: string;
	videoUrl: string | null;
	reviewedAt: string | null;
	picks: IFiledPick[];
	opponentPicks: IFiledPick[];
}

/**
 * A match played on Showdown as a team file has it, with what the user changed in it: when the
 * import adds the match, this stands over what its replays say.
 */
export interface IFiledMatch {
	opponentName: string;
	bestOf: 1 | 3;
	playedAt: string;
	filedByUser: boolean;
	games: IFiledGame[];
	/** The planned opponents whose six was taken from the match, to point at it once it is there. */
	plannedOpponentIds: string[];
}

/**
 * Notes a link import files with its games, e.g. from a VS Recorder export or a team file: a
 * game's by its replay's link, a match's by the links of its replays: its notes, tags by name
 * (shown, and taken off), its title and the opponent's sets. A team file also has the match itself.
 */
export interface IReplayNotesPayload {
	notes: {
		games: Record<string, string>;
		sets: Array<{
			urls: string[];
			notes: string;
			tags: string[];
			hiddenTags?: string[];
			roundLabel?: string | null;
			opponentTeam?: IImportedSet[];
			match?: IFiledMatch;
		}>;
	};
}

/**
 * Set for username and tournament imports, and for link imports that bring notes; link imports
 * list their replays as rows.
 */
export type ImportJobPayload =
	IShowdownUserPayload | ITournamentImportPayload | IReplayNotesPayload;

/** A replay import run by the worker; progress is streamed to the browser while it runs. */
export const importJobs = pgTable(
	'import_jobs',
	{
		id: uuid().primaryKey().defaultRandom(),
		userId: text()
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		/** Team every imported game is filed under; null files each replay under the team whose six matches its team preview. */
		teamId: uuid().references(() => teams.id, { onDelete: 'cascade' }),
		kind: importJobKindEnum().notNull(),
		status: importJobStatusEnum().notNull().default('QUEUED'),
		/** See ImportJobPayload; link imports list their replays in import_job_replays. */
		payload: jsonb().$type<ImportJobPayload>(),
		/** Replays to import; a username import knows it once its search has finished. */
		total: integer().notNull().default(0),
		processed: integer().notNull().default(0),
		imported: integer().notNull().default(0),
		/** Replays the user had already imported. */
		skipped: integer().notNull().default(0),
		failed: integer().notNull().default(0),
		/** Why the whole import stopped (e.g. IMPORT_FAILED); failures of single replays are on their rows. */
		errorCode: text(),
		errorMessage: text(),
		createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
		/** When the first run started; a resumed job keeps it. */
		startedAt: timestamp({ withTimezone: true }),
		/** Refreshed by the worker while it runs the job; a stale one means the worker died. */
		heartbeatAt: timestamp({ withTimezone: true }),
		/** Runs so far: a job taken over from a dead worker is resumed a few times, then failed. */
		attempts: smallint().notNull().default(0),
		finishedAt: timestamp({ withTimezone: true }),
	},
	(table) => [
		index().on(table.userId, table.createdAt),
		// Deleting a team finds its imports here instead of reading every import.
		index().on(table.teamId),
		// A user's imports queue up and run one at a time, oldest first.
		uniqueIndex('import_jobs_one_running_per_user')
			.on(table.userId)
			.where(sql`${table.status} = 'RUNNING'`),
		index('import_jobs_queued_index')
			.on(table.userId, table.createdAt)
			.where(sql`${table.status} = 'QUEUED'`),
		check(
			'import_jobs_counts_non_negative',
			sql`least(${table.total}, ${table.processed}, ${table.imported}, ${table.skipped}, ${table.failed}) >= 0`
		),
	]
);

/** One replay of an import, in the order it was pasted or found; the worker resumes from the pending ones. */
export const importJobReplays = pgTable(
	'import_job_replays',
	{
		jobId: uuid()
			.notNull()
			.references(() => importJobs.id, { onDelete: 'cascade' }),
		position: integer().notNull(),
		/** Canonical replay link; private replays keep their password. */
		url: text().notNull(),
		status: importReplayStatusEnum().notNull().default('PENDING'),
		/** Set when the replay failed, e.g. NOT_YOUR_REPLAY. */
		errorCode: text(),
		errorMessage: text(),
		processedAt: timestamp({ withTimezone: true }),
	},
	(table) => [
		primaryKey({ columns: [table.jobId, table.position] }),
		// Pending rows in order (the worker) and failed rows in order (the import details).
		index().on(table.jobId, table.status, table.position),
		check(
			'import_job_replays_error_when_failed',
			sql`(${table.status} = 'FAILED') = (${table.errorCode} is not null)`
		),
	]
);
