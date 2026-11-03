'use client';

import { IMPORT_JOB_STATUS } from '@focus-sash/contracts';
import { useImportJob } from '@focus-sash/hooks';
import {
	Button,
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
	Progress,
	Spinner,
} from '@focus-sash/ui';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { describeImportJob } from './describeImportJob';
import { IMPORT_JOB_TITLE } from './importJobTitle';
import { ImportStatus } from './ImportStatus';
import { ShowdownImportForm } from './ShowdownImportForm';

/** The import just queued from the dialog, live: its progress, outcome and where to see failures. */
const QueuedImport = ({ jobId, onImportMore }: { jobId: string; onImportMore: () => void }) => {
	const { data: job } = useImportJob(jobId);

	if (!job) {
		return <Spinner className='mx-auto size-6' />;
	}
	return (
		<div className='flex flex-col gap-5' aria-live='polite'>
			<div className='flex items-start justify-between gap-3'>
				<span className='flex flex-col gap-1'>
					<span className='font-heading text-lg'>{IMPORT_JOB_TITLE[job.status]}</span>
					<span className='text-sm text-muted'>{describeImportJob(job)}</span>
				</span>
				<ImportStatus job={job} />
			</div>
			{job.status === IMPORT_JOB_STATUS.Running && (
				<Progress
					label='Import progress'
					value={job.total > 0 ? (job.processed / job.total) * 100 : undefined}
				/>
			)}
			{job.error && (
				<p
					role='alert'
					className='rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm'
				>
					{job.error.message}
				</p>
			)}
			{job.failed > 0 && (
				<p className='text-sm text-muted'>
					{`${job.failed} could not be imported. `}
					<Link href='/import' className='text-link hover:underline'>
						See why on the import page
					</Link>
				</p>
			)}
			<DialogFooter>
				<Button variant='ghost' onClick={onImportMore}>
					Import more
				</Button>
				<DialogClose asChild>
					<Button variant='primary'>Done</Button>
				</DialogClose>
			</DialogFooter>
		</div>
	);
};

/**
 * Imports replays without leaving the page: the import form in a dialog opened by `children`,
 * then the queued import's live progress. Closing it leaves the import running.
 */
export const ImportDialog = ({ children }: { children: ReactNode }) => {
	const [jobId, setJobId] = useState<string | null>(null);

	return (
		<Dialog
			onOpenChange={(open) => {
				if (!open) {
					setJobId(null);
				}
			}}
		>
			<DialogTrigger asChild>{children}</DialogTrigger>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>import replays</DialogTitle>
					<DialogDescription>
						Each game is filed under the team you brought to it and Bo3 games are grouped into one
						match. Imports run in the background, so you can close this at any time.
					</DialogDescription>
				</DialogHeader>
				{jobId ? (
					<QueuedImport jobId={jobId} onImportMore={() => setJobId(null)} />
				) : (
					<ShowdownImportForm onQueued={setJobId} />
				)}
			</DialogContent>
		</Dialog>
	);
};
