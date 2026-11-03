'use client';

import { isImportFinished, useImportJob } from '@focus-sash/hooks';
import { Card, CardDescription, CardHeader, CardTitle, Spinner } from '@focus-sash/ui';
import { FailedReplaysTable } from './FailedReplaysTable';
import { ImportStatus } from './ImportStatus';
import { importSummary } from './importSummary';

/** Live progress of one import: a progress bar while it runs, the outcome and failures after. */
export const ImportProgressCard = ({ jobId }: { jobId: string }) => {
	const { data: job, isPending } = useImportJob(jobId);

	if (isPending || !job) {
		return (
			<Card>
				<Spinner className='mx-auto size-6' />
			</Card>
		);
	}

	const finished = isImportFinished(job);
	const percent = job.total > 0 ? Math.round((job.processed / job.total) * 100) : 0;
	const searching = !finished && job.total === 0;

	return (
		<Card aria-live='polite'>
			<CardHeader className='justify-between'>
				<span className='flex flex-col gap-1'>
					<CardTitle>{finished ? 'import finished' : 'importing replays'}</CardTitle>
					<CardDescription>
						{searching
							? 'Looking for replays on Pokémon Showdown…'
							: `${job.processed} of ${job.total} replays · ${importSummary(job)}`}
					</CardDescription>
				</span>
				<ImportStatus job={job} />
			</CardHeader>

			{!finished && (
				<div
					role='progressbar'
					aria-label='Import progress'
					aria-valuemin={0}
					aria-valuemax={100}
					aria-valuenow={searching ? undefined : percent}
					className='h-2 overflow-hidden rounded-full bg-surface-raised'
				>
					<div
						className={
							searching
								? 'h-full w-1/3 animate-pulse rounded-full bg-accent'
								: 'h-full rounded-full bg-accent transition-[width] duration-500'
						}
						style={searching ? undefined : { width: `${percent}%` }}
					/>
				</div>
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
