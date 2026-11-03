import { IMPORT_JOB_STATUS, type ImportJob } from '@focus-sash/contracts';
import { isImportFinished } from '@focus-sash/hooks';
import { formatReplayCount } from '@/lib/formatReplayCount';
import { importSummary } from './importSummary';

/** e.g. "12 of 40 replays · 11 imported · 1 failed", or what an import without replays yet does. */
export const describeImportJob = (job: ImportJob) => {
	if (job.total === 0 && !isImportFinished(job)) {
		return job.status === IMPORT_JOB_STATUS.Queued
			? 'Its replays are found when it starts'
			: 'Looking for replays on Pokémon Showdown…';
	}
	return `${job.processed.toLocaleString('en-US')} of ${formatReplayCount(job.total)} · ${importSummary(job)}`;
};
