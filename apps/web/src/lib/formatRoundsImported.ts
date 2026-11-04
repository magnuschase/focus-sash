import type { ImportJob } from '@focus-sash/contracts';
import { formatRoundCount } from '@/lib/formatRoundCount';

/** What a finished tournament import did, e.g. "Imported 3 rounds · 5 already there". */
export const formatRoundsImported = (job: Pick<ImportJob, 'total' | 'imported' | 'skipped'>) => {
	if (job.total === 0) {
		return 'No finished rounds of yours yet.';
	}
	if (!job.imported) {
		return 'No new rounds: every finished one is imported.';
	}
	return [
		`Imported ${formatRoundCount(job.imported)}`,
		job.skipped && `${job.skipped} already there`,
	]
		.filter(Boolean)
		.join(' · ');
};
