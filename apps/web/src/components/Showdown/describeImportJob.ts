import { IMPORT_JOB_KIND, IMPORT_JOB_STATUS, type ImportJob } from '@focus-sash/contracts';
import { isImportFinished } from '@focus-sash/hooks';
import { formatReplayCount } from '@/lib/formatReplayCount';
import { formatRoundCount } from '@/lib/formatRoundCount';
import { importSummary } from './importSummary';

/**
 * e.g. "12 of 40 replays · 11 imported · 1 failed" ("rounds" for a tournament), or what an import
 * that does not know its count yet does.
 */
export const describeImportJob = (job: ImportJob) => {
	const tournament = job.kind === IMPORT_JOB_KIND.LimitlessTournament;
	if (job.total === 0 && !isImportFinished(job)) {
		if (tournament) {
			return job.status === IMPORT_JOB_STATUS.Queued
				? 'Its rounds are read from Limitless when it starts'
				: 'Reading the tournament on Limitless…';
		}
		return job.status === IMPORT_JOB_STATUS.Queued
			? 'Its replays are found when it starts'
			: 'Looking for replays on Pokémon Showdown…';
	}
	const count = tournament ? formatRoundCount(job.total) : formatReplayCount(job.total);
	return `${job.processed.toLocaleString('en-US')} of ${count} · ${importSummary(job)}`;
};
