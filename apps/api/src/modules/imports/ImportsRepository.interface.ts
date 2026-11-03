import type { PaginationQuery } from '@focus-sash/contracts';
import type { ImportJobPayload, importJobs } from '@focus-sash/db';

export type ImportJobRecord = typeof importJobs.$inferSelect;

export interface INewImportJob {
	userId: string;
	teamId: string;
	kind: ImportJobRecord['kind'];
	payload: ImportJobPayload;
	total: number;
}

export interface IImportsRepository {
	/** The user's team, or null when it does not exist or belongs to someone else. */
	findTeam(userId: string, teamId: string): Promise<{ archivedAt: Date | null } | null>;
	hasShowdownAlias(userId: string): Promise<boolean>;
	isFormatAvailable(formatId: string): Promise<boolean>;
	/** Throws a unique violation of `import_jobs_one_unfinished_per_user` while another job runs. */
	create(job: INewImportJob): Promise<ImportJobRecord>;
	findById(userId: string, jobId: string): Promise<ImportJobRecord | null>;
	findPage(
		userId: string,
		query: PaginationQuery
	): Promise<{ items: ImportJobRecord[]; total: number }>;
	markFailed(jobId: string, message: string, finishedAt: Date): Promise<void>;
}
