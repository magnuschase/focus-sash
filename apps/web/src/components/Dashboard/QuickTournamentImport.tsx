'use client';

import { useImportTournament } from '@focus-sash/hooks';
import { InputFormFieldRHF } from '@focus-sash/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import {
	QuickTournamentImportFormSchema,
	type QuickTournamentImportFormValues,
} from '@/lib/schemas/tournaments/quickTournamentImportForm.schema';
import { TournamentImportStatus } from '../Tournaments/TournamentImportStatus';

/**
 * One field on the dashboard: paste a Limitless or Pokedata tournament's link and press Enter to import your
 * rounds into the team whose six your team sheet shows; the line below follows the import.
 */
export const QuickTournamentImport = () => {
	const importTournament = useImportTournament();
	const [jobId, setJobId] = useState<string | null>(null);
	const form = useForm<QuickTournamentImportFormValues>({
		resolver: zodResolver(QuickTournamentImportFormSchema),
		defaultValues: { link: '' },
	});

	const onSubmit = async ({ link }: QuickTournamentImportFormValues) => {
		// A second Enter while the first is on its way queues nothing.
		if (importTournament.isPending) {
			return;
		}
		try {
			const { job } = await importTournament.mutateAsync({
				tournament: link.trim(),
				follow: false,
			});
			setJobId(job.id);
			form.reset();
		} catch {
			// useImportTournament shows the error.
		}
	};

	return (
		<FormProvider {...form}>
			<form className='select-text' onSubmit={form.handleSubmit(onSubmit)} noValidate>
				<InputFormFieldRHF<QuickTournamentImportFormValues>
					name='link'
					label='Tournament URL or ID'
					placeholder='> a link from Limitless or Pokedata'
					description={
						jobId ? (
							<TournamentImportStatus jobId={jobId} />
						) : (
							'Press Enter: your rounds land in the team whose six your team sheet shows.'
						)
					}
					autocomplete={false}
				/>
			</form>
		</FormProvider>
	);
};
