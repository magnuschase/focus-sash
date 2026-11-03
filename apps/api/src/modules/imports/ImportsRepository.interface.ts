import type { ImportJobReplaysQuery, ImportJobsQuery } from '@focus-sash/contracts';
import type { IImportJobPayload, importJobReplays, importJobs } from '@focus-sash/db';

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

export interface IImportsRepository {
	/** The user's team, or null when it does not exist or belongs to someone else. */
	findTeam(userId: string, teamId: string): Promise<{ archivedAt: Date | null } | null>;
	hasShowdownAlias(userId: string): Promise<boolean>;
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
}
