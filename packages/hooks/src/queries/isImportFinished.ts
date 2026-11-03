import { IMPORT_JOB_STATUS, type ImportJob } from '@focus-sash/contracts';

export const isImportFinished = (job: Pick<ImportJob, 'status'>) =>
	job.status === IMPORT_JOB_STATUS.Succeeded || job.status === IMPORT_JOB_STATUS.Failed;
