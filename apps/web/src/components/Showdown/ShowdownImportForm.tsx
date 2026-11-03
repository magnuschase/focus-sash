'use client';

import { PLAYER_PLATFORM } from '@focus-sash/contracts';
import {
	ApiRequestError,
	useActiveTeam,
	useAliases,
	useFormats,
	useImportShowdownReplays,
	useImportShowdownUser,
	useTeams,
} from '@focus-sash/hooks';
import {
	Button,
	Card,
	CardDescription,
	CardHeader,
	CardTitle,
	InputFormFieldRHF,
	SelectFormFieldRHF,
	Spinner,
	TextareaFormFieldRHF,
	cn,
	toast,
} from '@focus-sash/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { pickDefaultFormatId, toFormatOptions } from '@/lib/formats';
import {
	SHOWDOWN_IMPORT_MODE,
	createShowdownImportFormSchema,
	type ShowdownImportFormValues,
	type ShowdownImportMode,
} from '@/lib/schemas/imports/showdownImportForm.schema';
import { splitReplayLinks } from '@/lib/splitReplayLinks';

const MODES: Array<{ value: ShowdownImportMode; label: string }> = [
	{ value: SHOWDOWN_IMPORT_MODE.Links, label: 'replay links' },
	{ value: SHOWDOWN_IMPORT_MODE.User, label: 'Showdown name' },
];

const SELECTABLE_TEAMS = { page: 1, pageSize: 50 } as const;
const URL_FIELD = /^urls\.(\d+)$/;

export const ShowdownImportForm = ({ onQueued }: { onQueued: (jobId: string) => void }) => {
	const [mode, setMode] = useState<ShowdownImportMode>(SHOWDOWN_IMPORT_MODE.Links);
	const { data: formats = [] } = useFormats();
	const { data: teams } = useTeams(SELECTABLE_TEAMS);
	const { data: activeTeam } = useActiveTeam();
	const { data: aliases } = useAliases();
	const importReplays = useImportShowdownReplays();
	const importUser = useImportShowdownUser();
	const isPending = importReplays.isPending || importUser.isPending;
	const showdownNames = (aliases ?? [])
		.filter((alias) => alias.platform === PLAYER_PLATFORM.Showdown)
		.map((alias) => alias.handle);
	const [firstShowdownName] = showdownNames;
	const needsShowdownName =
		mode === SHOWDOWN_IMPORT_MODE.Links && aliases !== undefined && showdownNames.length === 0;

	const form = useForm<ShowdownImportFormValues>({
		resolver: zodResolver(createShowdownImportFormSchema(mode)),
		defaultValues: { teamId: '', links: '', username: '', formatId: '' },
	});

	// Pre-fill the active team, the newest format and the user's first Showdown name.
	useEffect(() => {
		if (!form.getValues('teamId') && activeTeam) {
			form.setValue('teamId', activeTeam.id);
		}
		if (!form.getValues('formatId') && formats.length) {
			form.setValue('formatId', pickDefaultFormatId(formats));
		}
		if (!form.getValues('username') && firstShowdownName) {
			form.setValue('username', firstShowdownName);
		}
	}, [form, activeTeam, formats, firstShowdownName]);

	const queue = ({ teamId, links, username, formatId }: ShowdownImportFormValues) =>
		mode === SHOWDOWN_IMPORT_MODE.Links
			? importReplays.mutateAsync({ teamId, urls: splitReplayLinks(links) })
			: importUser.mutateAsync({ teamId, username: username.trim(), formatId });

	const onSubmit = async (values: ShowdownImportFormValues) => {
		try {
			const job = await queue(values);
			toast.success('Import started');
			form.setValue('links', '');
			onQueued(job.id);
		} catch (error) {
			// The API names the links it rejected (`urls.<index>`); point at them in the field too.
			const rejected =
				error instanceof ApiRequestError
					? error.details.flatMap((detail) => URL_FIELD.exec(detail.field)?.[1] ?? [])
					: [];
			if (rejected.length) {
				form.setError('links', {
					message: `Not a replay link: entry ${rejected.map((index) => Number(index) + 1).join(', ')}`,
				});
			}
		}
	};

	const teamOptions = (teams?.items ?? []).map((team) => ({ value: team.id, label: team.name }));

	return (
		<Card>
			<CardHeader className='flex-col items-start gap-1'>
				<CardTitle>import replays</CardTitle>
				<CardDescription>
					Games are filed under the team you pick; Bo3 games are grouped into one match. Imports run
					in the background, so you can leave this page.
				</CardDescription>
			</CardHeader>
			<div role='tablist' aria-label='Import from' className='mb-5 flex gap-1'>
				{MODES.map((option) => (
					<Button
						key={option.value}
						type='button'
						role='tab'
						aria-selected={mode === option.value}
						size='sm'
						variant={mode === option.value ? 'secondary' : 'ghost'}
						className={cn(mode === option.value && 'text-foreground')}
						onClick={() => {
							setMode(option.value);
							form.clearErrors();
						}}
					>
						{option.label}
					</Button>
				))}
			</div>
			{needsShowdownName && (
				<p
					role='status'
					className='mb-5 rounded-lg border border-accent/40 bg-accent-muted px-4 py-3 text-sm'
				>
					Add your Showdown name on your{' '}
					<Link href='/user' className='text-link hover:underline'>
						account page
					</Link>{' '}
					first: it tells the import which side of each replay you played.
				</p>
			)}
			{teams && teamOptions.length === 0 && (
				<p
					role='status'
					className='mb-5 rounded-lg border border-accent/40 bg-accent-muted px-4 py-3 text-sm'
				>
					<Link href='/teams' className='text-link hover:underline'>
						Import your team
					</Link>{' '}
					first, so the games have a team to belong to.
				</p>
			)}
			<FormProvider {...form}>
				<form className='flex flex-col gap-5' onSubmit={form.handleSubmit(onSubmit)} noValidate>
					{mode === SHOWDOWN_IMPORT_MODE.Links ? (
						<TextareaFormFieldRHF<ShowdownImportFormValues>
							name='links'
							label='Replay links'
							description='One per line. Private replays need the full link, including the password.'
							placeholder='https://replay.pokemonshowdown.com/gen9championsvgc2026regmcbo3-…'
							rows={6}
						/>
					) : (
						<div className='grid gap-5 sm:grid-cols-2'>
							<InputFormFieldRHF<ShowdownImportFormValues>
								name='username'
								label='Showdown name'
								description='Imports its newest public replays (up to 200).'
								maxLength={18}
								autocomplete={false}
							/>
							<SelectFormFieldRHF<ShowdownImportFormValues>
								name='formatId'
								label='Format'
								placeholder='Pick a format'
								options={toFormatOptions(formats)}
							/>
						</div>
					)}
					<SelectFormFieldRHF<ShowdownImportFormValues>
						name='teamId'
						label='Team'
						placeholder='Pick the team you played'
						options={teamOptions}
					/>
					<Button
						type='submit'
						variant='primary'
						className='self-start'
						disabled={isPending || needsShowdownName}
					>
						{isPending && <Spinner className='text-white' />}
						Start import
					</Button>
				</form>
			</FormProvider>
		</Card>
	);
};
