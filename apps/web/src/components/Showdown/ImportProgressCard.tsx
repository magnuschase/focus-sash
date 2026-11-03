'use client';

import { isImportFinished, useImportJob } from '@focus-sash/hooks';
import { Card, CardDescription, CardHeader, CardTitle, MonoLabel, Spinner } from '@focus-sash/ui';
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

			{job.errors.length > 0 && (
				<div className='mt-5 flex flex-col gap-2'>
					<MonoLabel>Not imported</MonoLabel>
					<ul className='flex max-h-64 flex-col gap-1.5 overflow-y-auto text-sm'>
						{job.errors.map((error, index) => (
							<li
								key={`${error.target}-${index}`}
								className='rounded-md bg-surface-raised px-3 py-2'
							>
								<span className='block truncate font-mono text-xs text-subtle'>{error.target}</span>
								{error.message}
							</li>
						))}
					</ul>
				</div>
			)}
		</Card>
	);
};
