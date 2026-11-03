import type { ImportJob } from '@focus-sash/contracts';

/** "3 imported · 1 already imported · 2 failed" (zero counts left out). */
export const importSummary = (job: Pick<ImportJob, 'imported' | 'skipped' | 'errors'>) =>
	[
		job.imported && `${job.imported} imported`,
		job.skipped && `${job.skipped} already imported`,
		job.errors.length && `${job.errors.length} failed`,
	]
		.filter(Boolean)
		.join(' · ') || 'nothing imported';
