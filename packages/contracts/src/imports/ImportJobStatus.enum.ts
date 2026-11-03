export const IMPORT_JOB_STATUS = {
	Queued: 'QUEUED',
	Running: 'RUNNING',
	Succeeded: 'SUCCEEDED',
	Failed: 'FAILED',
} as const;

export type ImportJobStatus = (typeof IMPORT_JOB_STATUS)[keyof typeof IMPORT_JOB_STATUS];
