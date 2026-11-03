import type { ImportJob, ImportJobError, ImportJobReplay } from '@focus-sash/contracts';
import type { ImportJobRecord, ImportJobReplayRecord } from './ImportsRepository.interface';

const toError = (code: string | null, message: string | null): ImportJobError | null =>
	code ? { code, message: message ?? '' } : null;

export const toImportJobResponse = (job: ImportJobRecord): ImportJob => ({
	id: job.id,
	kind: job.kind,
	status: job.status,
	teamId: job.teamId,
	total: job.total,
	processed: job.processed,
	imported: job.imported,
	skipped: job.skipped,
	failed: job.failed,
	error: toError(job.errorCode, job.errorMessage),
	createdAt: job.createdAt.toISOString(),
	startedAt: job.startedAt?.toISOString() ?? null,
	finishedAt: job.finishedAt?.toISOString() ?? null,
});

export const toImportJobReplayResponse = (replay: ImportJobReplayRecord): ImportJobReplay => ({
	position: replay.position,
	url: replay.url,
	status: replay.status,
	error: toError(replay.errorCode, replay.errorMessage),
	processedAt: replay.processedAt?.toISOString() ?? null,
});
