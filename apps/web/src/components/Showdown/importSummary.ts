import type { ImportJob } from '@focus-sash/contracts';

/** "3 imported · 1 already imported · 2 failed" (zero counts left out). */
export const importSummary = (job: Pick<ImportJob, 'imported' | 'skipped' | 'failed'>) =>
	[
		job.imported && `${job.imported} imported`,
		job.skipped && `${job.skipped} already imported`,
		job.failed && `${job.failed} failed`,
	]
		.filter(Boolean)
		.join(' · ') || 'nothing imported';
