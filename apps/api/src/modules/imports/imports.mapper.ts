import type { ImportJob } from '@focus-sash/contracts';
import type { ImportJobRecord } from './ImportsRepository.interface';

export const toImportJobResponse = (job: ImportJobRecord): ImportJob => ({
	id: job.id,
	kind: job.kind,
	status: job.status,
	teamId: job.teamId,
	total: job.total,
	processed: job.processed,
	imported: job.imported,
	skipped: job.skipped,
	errors: job.errors,
	createdAt: job.createdAt.toISOString(),
	startedAt: job.startedAt?.toISOString() ?? null,
	finishedAt: job.finishedAt?.toISOString() ?? null,
});
