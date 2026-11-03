import type { ImportJobReplaysQuery, ImportJobsQuery } from '@focus-sash/contracts';
import type { IImportJobPayload, importJobReplays, importJobs } from '@focus-sash/db';
import type { ITeamCandidate } from '@focus-sash/integrations';
import type { RawGame } from '@focus-sash/pasrs';

export type ImportJobRecord = typeof importJobs.$inferSelect;
export type ImportJobReplayRecord = typeof importJobReplays.$inferSelect;

export interface INewImportJob {
	userId: string;
	/** Null: each replay goes to the team whose six matches its team preview. */
	teamId: string | null;
	kind: ImportJobRecord['kind'];
	payload: IImportJobPayload | null;
	/** Replay links in the order they were pasted; empty for a username import (the worker searches). */
	urls: string[];
}

/** An imported Showdown match with the replay of its first game, which shows the user's six. */
export interface IImportedMatchRecord {
	matchId: string;
	teamId: string;
	formatId: string;
	opponentName: string;
	raw: Pick<RawGame, 'p1' | 'p2' | 'team1' | 'team2'>;
}

export interface IImportsRepository {
	/** The user's team, or null when it does not exist or belongs to someone else. */
	findTeam(userId: string, teamId: string): Promise<{ archivedAt: Date | null } | null>;
	hasShowdownAlias(userId: string): Promise<boolean>;
	findShowdownNames(userId: string): Promise<string[]>;
	hasTeams(userId: string): Promise<boolean>;
	isFormatAvailable(formatId: string): Promise<boolean>;
	/** Stores the job and one row per replay link in a single transaction. */
	create(job: INewImportJob): Promise<ImportJobRecord>;
	findById(userId: string, jobId: string): Promise<ImportJobRecord | null>;
	findPage(
		userId: string,
		query: ImportJobsQuery
	): Promise<{ items: ImportJobRecord[]; total: number }>;
	/** The job's replays in order; call it only for a job of the user's. */
	findReplayPage(
		jobId: string,
		query: ImportJobReplaysQuery
	): Promise<{ items: ImportJobReplayRecord[]; total: number }>;
	findImportedMatches(userId: string): Promise<IImportedMatchRecord[]>;
	findTeamCandidates(userId: string): Promise<ITeamCandidate[]>;
	/** Base species id of every species, e.g. "urshifurapidstrike" → "urshifu". */
	findBaseSpecies(): Promise<Map<string, string>>;
	/** Moves each match to its team in one transaction, storing a USER revision for each. */
	moveMatches(moves: Array<{ matchId: string; teamId: string }>, authorId: string): Promise<void>;
}
