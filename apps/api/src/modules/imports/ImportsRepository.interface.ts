import type { ImportJobReplaysQuery, PaginationQuery } from '@focus-sash/contracts';
import type { IImportJobPayload, importJobReplays, importJobs } from '@focus-sash/db';

export type ImportJobRecord = typeof importJobs.$inferSelect;
export type ImportJobReplayRecord = typeof importJobReplays.$inferSelect;

export interface INewImportJob {
	userId: string;
	teamId: string;
	kind: ImportJobRecord['kind'];
	payload: IImportJobPayload | null;
	/** Replay links in the order they were pasted; empty for a username import (the worker searches). */
	urls: string[];
}

export interface IImportsRepository {
	/** The user's team, or null when it does not exist or belongs to someone else. */
	findTeam(userId: string, teamId: string): Promise<{ archivedAt: Date | null } | null>;
	hasShowdownAlias(userId: string): Promise<boolean>;
	isFormatAvailable(formatId: string): Promise<boolean>;
	/**
	 * Stores the job and one row per replay link in a single transaction. Throws a unique violation
	 * of `import_jobs_one_unfinished_per_user` while another job runs.
	 */
	create(job: INewImportJob): Promise<ImportJobRecord>;
	findById(userId: string, jobId: string): Promise<ImportJobRecord | null>;
	findPage(
		userId: string,
		query: PaginationQuery
	): Promise<{ items: ImportJobRecord[]; total: number }>;
	/** The job's replays in order; call it only for a job of the user's. */
	findReplayPage(
		jobId: string,
		query: ImportJobReplaysQuery
	): Promise<{ items: ImportJobReplayRecord[]; total: number }>;
	markFailed(jobId: string, message: string, finishedAt: Date): Promise<void>;
}
