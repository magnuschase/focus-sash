import { IMPORT_JOB_STATUS } from '@focus-sash/contracts';

/** What an import shows as its title in each status. */
export const IMPORT_JOB_TITLE = {
	[IMPORT_JOB_STATUS.Queued]: 'waiting in the queue',
	[IMPORT_JOB_STATUS.Running]: 'importing replays',
	[IMPORT_JOB_STATUS.Succeeded]: 'import finished',
	[IMPORT_JOB_STATUS.Failed]: 'import finished',
} as const;
