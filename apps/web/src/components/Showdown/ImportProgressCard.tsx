'use client';

import { IMPORT_JOB_STATUS, type ImportJob } from '@focus-sash/contracts';
import { isImportFinished, useImportJob } from '@focus-sash/hooks';
import { Card, CardDescription, CardHeader, CardTitle, Progress, Spinner } from '@focus-sash/ui';
import { formatReplayCount } from '@/lib/formatReplayCount';
import { FailedReplaysTable } from './FailedReplaysTable';
import { ImportStatus } from './ImportStatus';
import { importSummary } from './importSummary';

const TITLE = {
	[IMPORT_JOB_STATUS.Queued]: 'waiting in the queue',
	[IMPORT_JOB_STATUS.Running]: 'importing replays',
	[IMPORT_JOB_STATUS.Succeeded]: 'import finished',
	[IMPORT_JOB_STATUS.Failed]: 'import finished',
} as const;

const describeJob = (job: ImportJob) => {
	if (job.total === 0 && !isImportFinished(job)) {
		return job.status === IMPORT_JOB_STATUS.Queued
			? 'Its replays are found when it starts'
			: 'Looking for replays on Pokémon Showdown…';
	}
	return `${job.processed.toLocaleString('en-US')} of ${formatReplayCount(job.total)} · ${importSummary(job)}`;
};

/** One import: a progress bar while it runs, the outcome and the failed replays. */
export const ImportProgressCard = ({ jobId }: { jobId: string }) => {
	const { data: job, isPending } = useImportJob(jobId);

	if (isPending || !job) {
		return (
			<Card>
				<Spinner className='mx-auto size-6' />
			</Card>
		);
	}

	const running = job.status === IMPORT_JOB_STATUS.Running;

	return (
		<Card aria-live='polite'>
			<CardHeader className='justify-between'>
				<span className='flex flex-col gap-1'>
					<CardTitle>{TITLE[job.status]}</CardTitle>
					<CardDescription>{describeJob(job)}</CardDescription>
				</span>
				<ImportStatus job={job} />
			</CardHeader>

			{running && (
				<Progress
					label='Import progress'
					value={job.total > 0 ? (job.processed / job.total) * 100 : undefined}
				/>
			)}

			{job.error && (
				<p
					role='alert'
					className='mt-5 rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm'
				>
					{job.error.message}
				</p>
			)}

			{job.failed > 0 && <FailedReplaysTable jobId={job.id} />}
		</Card>
	);
};
