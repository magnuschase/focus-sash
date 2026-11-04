'use client';

import {
	IMPORT_JOB_KIND,
	IMPORT_JOB_STATUS,
	MAX_PAGE_SIZE,
	type ImportJob,
} from '@focus-sash/contracts';
import { useImportJobs } from '@focus-sash/hooks';
import { Card, CardDescription, CardHeader, CardTitle, MonoLabel, Progress } from '@focus-sash/ui';
import { formatDuration } from '@/lib/formatDuration';
import { formatReplayCount } from '@/lib/formatReplayCount';
import { importSummary } from './importSummary';
import { useImportRate } from './useImportRate';

const UNFINISHED = {
	status: [IMPORT_JOB_STATUS.Queued, IMPORT_JOB_STATUS.Running],
	page: 1,
	pageSize: MAX_PAGE_SIZE,
};

const left = (job: ImportJob) => Math.max(job.total - job.processed, 0);

const describeWaiting = (job: ImportJob) => {
	if (job.kind === IMPORT_JOB_KIND.ShowdownUser) {
		return 'replays of a Showdown name (found when it starts)';
	}
	return job.kind === IMPORT_JOB_KIND.LimitlessTournament
		? 'rounds of a Limitless tournament'
		: formatReplayCount(job.total);
};

/**
 * The user's import queue: the running import with live progress and the measured speed, then the
 * imports waiting behind it, with the replays left in all of them and a rough time to finish.
 */
export const ImportQueueCard = () => {
	const { data } = useImportJobs(UNFINISHED);
	const jobs = [...(data?.items ?? [])].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
	const running = jobs.find((job) => job.status === IMPORT_JOB_STATUS.Running) ?? null;
	const waiting = jobs.filter((job) => job.status === IMPORT_JOB_STATUS.Queued);
	const rate = useImportRate(running);

	if (!jobs.length) {
		return null;
	}
	const remaining = jobs.reduce((sum, job) => sum + left(job), 0);
	const searching = running !== null && running.total === 0;
	const timeLeft = rate ? ` · ${formatDuration(remaining / rate)} left` : '';

	return (
		<Card aria-live='polite'>
			<CardHeader className='flex-col items-start gap-1'>
				<CardTitle>import queue</CardTitle>
				<CardDescription>
					{`${formatReplayCount(remaining)} to go${timeLeft}`}
					{waiting.length > 0 && ` · ${waiting.length} waiting after the current import`}
				</CardDescription>
			</CardHeader>

			{running ? (
				<div className='flex flex-col gap-2'>
					<div className='flex flex-wrap items-baseline justify-between gap-2 text-sm'>
						<span>
							{searching
								? 'Looking for replays on Pokémon Showdown…'
								: `${running.processed.toLocaleString('en-US')} of ${formatReplayCount(running.total)}`}
						</span>
						{rate !== null && (
							<span className='font-mono text-xs text-muted'>
								{`${(rate * 60).toFixed(0)} replays / min`}
							</span>
						)}
					</div>
					<Progress
						label='Current import'
						value={searching ? undefined : (running.processed / running.total) * 100}
					/>
					{running.processed > 0 && <p className='text-xs text-muted'>{importSummary(running)}</p>}
				</div>
			) : (
				<p className='text-sm text-muted'>Starting the next import…</p>
			)}

			{waiting.length > 0 && (
				<div className='mt-5 flex flex-col gap-2'>
					<MonoLabel>Waiting</MonoLabel>
					<ol className='flex flex-col gap-1.5 text-sm'>
						{waiting.map((job, index) => (
							<li
								key={job.id}
								className='flex justify-between gap-3 rounded-md bg-surface-raised px-3 py-2'
							>
								<span>{`${index + 1}. ${describeWaiting(job)}`}</span>
								<span className='font-mono text-xs text-subtle'>
									{`queued ${new Date(job.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
								</span>
							</li>
						))}
					</ol>
				</div>
			)}
		</Card>
	);
};
