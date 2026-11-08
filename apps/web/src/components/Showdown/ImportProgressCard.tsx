'use client';

import { IMPORT_JOB_STATUS } from '@focus-sash/contracts';
import { useImportJob } from '@focus-sash/hooks';
import { Card, CardDescription, CardHeader, CardTitle, Progress, Spinner } from '@focus-sash/ui';
import { describeImportJob } from './describeImportJob';
import { FailedReplaysTable } from './FailedReplaysTable';
import { LoadError } from '../AppShell/LoadError';
import { IMPORT_JOB_TITLE } from './importJobTitle';
import { ImportStatus } from './ImportStatus';

/** One import: a progress bar while it runs, the outcome and the failed replays. */
export const ImportProgressCard = ({ jobId }: { jobId: string }) => {
	const { data: job, isError } = useImportJob(jobId);

	if (!job) {
		return isError ? (
			<LoadError what='this import' />
		) : (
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
					<CardTitle>{IMPORT_JOB_TITLE[job.status]}</CardTitle>
					<CardDescription>{describeImportJob(job)}</CardDescription>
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
