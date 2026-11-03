'use client';

import {
	IMPORT_JOB_STATUS,
	IMPORT_REPLAY_STATUS,
	MAX_REPLAY_LINKS_PER_REQUEST,
	PLAYER_PLATFORM,
} from '@focus-sash/contracts';
import {
	isImportFinished,
	useAliases,
	useImportJob,
	useImportJobReplays,
	useImportShowdownReplays,
} from '@focus-sash/hooks';
import { InputFormFieldRHF, Spinner } from '@focus-sash/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { findReplayLinks } from '@/lib/findReplayLinks';
import { formatReplayCount } from '@/lib/formatReplayCount';
import {
	QuickReplayImportFormSchema,
	type QuickReplayImportFormValues,
} from '@/lib/schemas/imports/quickReplayImportForm.schema';

/** What became of the replay queued last: waiting, importing, imported, or why it was not. */
const QuickImportStatus = ({ jobId }: { jobId: string }) => {
	const { data: job } = useImportJob(jobId);
	const { data: failed } = useImportJobReplays(
		jobId,
		{ status: IMPORT_REPLAY_STATUS.Failed, page: 1, pageSize: 1 },
		{ enabled: Boolean(job?.failed) }
	);

	if (!job || !isImportFinished(job)) {
		return (
			<span className='flex items-center gap-2'>
				<Spinner className='size-3' />
				{job?.status === IMPORT_JOB_STATUS.Running ? 'Importing…' : 'Waiting in the queue…'}
			</span>
		);
	}
	if (job.error) {
		return <span className='text-danger'>{job.error.message}</span>;
	}
	if (job.failed > 0) {
		return (
			<span className='text-danger'>
				{failed?.items[0]?.error?.message ?? `${formatReplayCount(job.failed)} not imported.`}{' '}
				<Link href='/import' className='text-link hover:underline'>
					Details
				</Link>
			</span>
		);
	}
	if (job.imported > 0) {
		return (
			<span className='text-success'>
				{`Imported ${formatReplayCount(job.imported)} into the team that played it.`}
			</span>
		);
	}
	return <span>Already imported.</span>;
};

/**
 * One field on the dashboard: paste a replay link and press Enter to import it, filed under the
 * team whose six it shows; the line below follows the import.
 */
export const QuickReplayImport = () => {
	const { data: aliases } = useAliases();
	const importReplays = useImportShowdownReplays();
	const [jobId, setJobId] = useState<string | null>(null);
	const needsShowdownName =
		aliases !== undefined && !aliases.some((alias) => alias.platform === PLAYER_PLATFORM.Showdown);
	const form = useForm<QuickReplayImportFormValues>({
		resolver: zodResolver(QuickReplayImportFormSchema),
		defaultValues: { link: '' },
	});

	const onSubmit = async ({ link }: QuickReplayImportFormValues) => {
		// A second Enter while the first is on its way queues nothing.
		if (importReplays.isPending) {
			return;
		}
		try {
			const job = await importReplays.mutateAsync({
				teamId: null,
				urls: findReplayLinks(link).slice(0, MAX_REPLAY_LINKS_PER_REQUEST),
			});
			setJobId(job.id);
			form.reset();
		} catch {
			// useImportShowdownReplays shows the error.
		}
	};

	const description = (() => {
		if (needsShowdownName) {
			return (
				<>
					Add your Showdown name on your{' '}
					<Link href='/user' className='text-link hover:underline'>
						account page
					</Link>{' '}
					first.
				</>
			);
		}
		return jobId ? (
			<QuickImportStatus jobId={jobId} />
		) : (
			'Paste a replay link and press Enter: it lands in the team whose six it shows.'
		);
	})();

	return (
		<FormProvider {...form}>
			<form className='select-text' onSubmit={form.handleSubmit(onSubmit)} noValidate>
				<InputFormFieldRHF<QuickReplayImportFormValues>
					name='link'
					label='Quick import replay'
					placeholder='> https://replay.pokemonshowdown.com/…'
					description={description}
					disabled={needsShowdownName}
					autocomplete={false}
				/>
			</form>
		</FormProvider>
	);
};
