import { IMPORT_JOB_STATUS, type ImportJob } from '@focus-sash/contracts';
import { StatusPill } from '@focus-sash/ui';

const TONE = {
	[IMPORT_JOB_STATUS.Queued]: 'muted',
	[IMPORT_JOB_STATUS.Running]: 'accent',
	[IMPORT_JOB_STATUS.Succeeded]: 'success',
	[IMPORT_JOB_STATUS.Failed]: 'danger',
} as const;

const LABEL = {
	[IMPORT_JOB_STATUS.Queued]: 'queued',
	[IMPORT_JOB_STATUS.Running]: 'importing',
	[IMPORT_JOB_STATUS.Succeeded]: 'done',
	[IMPORT_JOB_STATUS.Failed]: 'failed',
} as const;

export const ImportStatus = ({ job }: { job: Pick<ImportJob, 'status'> }) => (
	<StatusPill tone={TONE[job.status]}>{LABEL[job.status]}</StatusPill>
);
