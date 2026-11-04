'use client';

import { IMPORT_JOB_STATUS } from '@focus-sash/contracts';
import { isImportFinished, useImportJob } from '@focus-sash/hooks';
import { Spinner } from '@focus-sash/ui';
import { formatRoundCount } from '@/lib/formatRoundCount';
import { formatRoundsImported } from '@/lib/formatRoundsImported';

/** What became of a tournament import: waiting, importing, or the rounds it imported. */
export const TournamentImportStatus = ({ jobId }: { jobId: string }) => {
	const { data: job } = useImportJob(jobId);

	if (!job || !isImportFinished(job)) {
		return (
			<span role='status' className='flex items-center gap-2'>
				<Spinner className='size-3' />
				{job?.status === IMPORT_JOB_STATUS.Running
					? `Importing your rounds… ${job.total ? `${job.processed} of ${formatRoundCount(job.total)}` : ''}`
					: 'Waiting in the import queue…'}
			</span>
		);
	}
	if (job.error) {
		return <span className='text-danger'>{job.error.message}</span>;
	}
	return (
		<span role='status' className={job.failed ? 'text-danger' : 'text-success'}>
			{formatRoundsImported(job)}
			{job.failed > 0 && ` · ${formatRoundCount(job.failed)} could not be imported`}
		</span>
	);
};
