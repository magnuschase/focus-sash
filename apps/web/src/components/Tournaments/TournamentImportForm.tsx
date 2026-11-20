'use client';

import { PLAYER_PLATFORM } from '@focus-sash/contracts';
import { useAliases, useImportTournament, useTeams } from '@focus-sash/hooks';
import {
	Button,
	InputFormFieldRHF,
	SelectFormFieldRHF,
	Spinner,
	SwitchFormFieldRHF,
} from '@focus-sash/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import { Download } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { isPokedataTournamentLink } from '@/lib/isPokedataTournamentLink';
import {
	MATCH_TEAM_BY_SHEET,
	TournamentImportFormSchema,
	type TournamentImportFormValues,
} from '@/lib/schemas/tournaments/tournamentImportForm.schema';
import { TournamentImportStatus } from './TournamentImportStatus';

const SELECTABLE_TEAMS = { page: 1, pageSize: 50 } as const;

/**
 * A tournament to import from Limitless or Pokedata: the user's finished rounds become matches of
 * the team they played (found by their team sheet, or picked), with each opponent's team sheet.
 * Following it imports new rounds while it runs.
 */
export const TournamentImportForm = ({ initialLink = '' }: { initialLink?: string }) => {
	const { data: teams } = useTeams(SELECTABLE_TEAMS);
	const { data: aliases } = useAliases();
	const importTournament = useImportTournament();
	const [jobId, setJobId] = useState<string | null>(null);
	const form = useForm<TournamentImportFormValues>({
		resolver: zodResolver(TournamentImportFormSchema),
		defaultValues: {
			tournament: initialLink,
			teamId: MATCH_TEAM_BY_SHEET,
			player: '',
			follow: false,
		},
	});
	const onPokedata = isPokedataTournamentLink(
		useWatch({ control: form.control, name: 'tournament' })
	);
	const platform = onPokedata ? PLAYER_PLATFORM.Rk9 : PLAYER_PLATFORM.Limitless;
	const names = (aliases ?? [])
		.filter((alias) => alias.platform === platform)
		.map((alias) => alias.handle);
	const nameKind = onPokedata ? 'RK9 name' : 'Limitless username';
	const nameHint = onPokedata ? 'Your full name, as on RK9' : 'Your Limitless username';

	const onSubmit = async ({ tournament, teamId, player, follow }: TournamentImportFormValues) => {
		try {
			const { job } = await importTournament.mutateAsync({
				tournament: tournament.trim(),
				teamId: teamId === MATCH_TEAM_BY_SHEET ? undefined : teamId,
				player: player.trim() || undefined,
				follow,
			});
			setJobId(job.id);
			form.reset({ tournament: '', teamId, player, follow: false });
		} catch {
			// useImportTournament shows the error.
		}
	};

	const teamOptions = [
		{ value: MATCH_TEAM_BY_SHEET, label: 'The team I brought (matched by my team sheet)' },
		...(teams?.items ?? [])
			.filter((team) => !team.archivedAt)
			.map((team) => ({ value: team.id, label: team.name })),
	];

	return (
		<FormProvider {...form}>
			<form className='flex flex-col gap-4' onSubmit={form.handleSubmit(onSubmit)} noValidate>
				<div className='grid items-start gap-4 md:grid-cols-2'>
					<InputFormFieldRHF<TournamentImportFormValues>
						name='tournament'
						label='Tournament'
						placeholder='A link from Limitless or Pokedata'
						autocomplete={false}
					/>
					<SelectFormFieldRHF<TournamentImportFormValues>
						name='teamId'
						label='File the rounds under'
						options={teamOptions}
					/>
					<InputFormFieldRHF<TournamentImportFormValues>
						name='player'
						label='You played as'
						placeholder={names.length ? names.join(', ') : nameHint}
						description={
							names.length ? (
								`Leave it empty to look for your ${nameKind}s.`
							) : (
								<>
									Or add your {nameKind} on your{' '}
									<Link href='/user' className='text-link hover:underline'>
										account page
									</Link>
									.
								</>
							)
						}
						maxLength={100}
						autocomplete={false}
					/>
					<SwitchFormFieldRHF<TournamentImportFormValues>
						name='follow'
						label='Follow while it runs'
						description='Official tournaments on Pokedata: new rounds are imported every 3 minutes until the final (at most 3 at once). Limitless shares a tournament only once it is over.'
					/>
				</div>
				<div className='flex flex-wrap items-center justify-between gap-3'>
					<span className='text-sm text-muted'>
						{jobId && <TournamentImportStatus jobId={jobId} />}
					</span>
					<Button type='submit' variant='primary' disabled={form.formState.isSubmitting}>
						{form.formState.isSubmitting ? (
							<Spinner className='text-white' />
						) : (
							<Download aria-hidden />
						)}
						Import my rounds
					</Button>
				</div>
			</form>
		</FormProvider>
	);
};
