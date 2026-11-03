'use client';

import { MAX_REPLAY_LINKS_PER_REQUEST, PLAYER_PLATFORM } from '@focus-sash/contracts';
import {
	ApiRequestError,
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
import { useEffect, useMemo, useState } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { findReplayLinks } from '@/lib/findReplayLinks';
import { formatReplayCount } from '@/lib/formatReplayCount';
import { pickDefaultFormatId, toFormatOptions } from '@/lib/formats';
import {
	MATCH_TEAM_BY_PREVIEW,
	SHOWDOWN_IMPORT_MODE,
	createShowdownImportFormSchema,
	type ShowdownImportFormValues,
	type ShowdownImportMode,
} from '@/lib/schemas/imports/showdownImportForm.schema';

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
	const { data: aliases } = useAliases();
	const importReplays = useImportShowdownReplays();
	const importUser = useImportShowdownUser();
	const showdownNames = (aliases ?? [])
		.filter((alias) => alias.platform === PLAYER_PLATFORM.Showdown)
		.map((alias) => alias.handle);
	const [firstShowdownName] = showdownNames;
	const needsShowdownName =
		mode === SHOWDOWN_IMPORT_MODE.Links && aliases !== undefined && showdownNames.length === 0;

	const form = useForm<ShowdownImportFormValues>({
		resolver: zodResolver(createShowdownImportFormSchema(mode)),
		defaultValues: { teamId: MATCH_TEAM_BY_PREVIEW, links: '', username: '', formatId: '' },
	});
	const isPending = form.formState.isSubmitting;
	const linksText = useWatch({ control: form.control, name: 'links' });
	const foundLinks = useMemo(() => findReplayLinks(linksText), [linksText]);

	// Pre-fill the newest format and the user's first Showdown name.
	useEffect(() => {
		if (!form.getValues('formatId') && formats.length) {
			form.setValue('formatId', pickDefaultFormatId(formats));
		}
		if (!form.getValues('username') && firstShowdownName) {
			form.setValue('username', firstShowdownName);
		}
	}, [form, formats, firstShowdownName]);

	const toTeamId = (teamId: string) => (teamId === MATCH_TEAM_BY_PREVIEW ? null : teamId);

	const queueUser = async ({ teamId, username, formatId }: ShowdownImportFormValues) => {
		try {
			const job = await importUser.mutateAsync({
				teamId: toTeamId(teamId),
				username: username.trim(),
				formatId,
			});
			toast.success('Import queued');
			onQueued(job.id);
		} catch {
			// useImportShowdownUser shows the error.
		}
	};

	/**
	 * Queues every link found in the field. A paste longer than one request allows becomes several
	 * imports, queued in order; if one fails, the links not queued yet stay in the field.
	 */
	const queueLinks = async ({ teamId }: ShowdownImportFormValues) => {
		let firstJobId: string | null = null;
		for (let start = 0; start < foundLinks.length; start += MAX_REPLAY_LINKS_PER_REQUEST) {
			try {
				// eslint-disable-next-line no-await-in-loop -- imports queue in the order they were pasted
				const job = await importReplays.mutateAsync({
					teamId: toTeamId(teamId),
					urls: foundLinks.slice(start, start + MAX_REPLAY_LINKS_PER_REQUEST),
				});
				firstJobId ??= job.id;
			} catch (error) {
				form.setValue('links', foundLinks.slice(start).join('\n'));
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
				if (firstJobId) {
					toast.success(`Queued ${formatReplayCount(start)}; the rest are still in the field`);
					onQueued(firstJobId);
				}
				return;
			}
		}
		toast.success(`Queued ${formatReplayCount(foundLinks.length)}`);
		form.setValue('links', '');
		if (firstJobId) {
			onQueued(firstJobId);
		}
	};

	const onSubmit = (values: ShowdownImportFormValues) =>
		mode === SHOWDOWN_IMPORT_MODE.Links ? queueLinks(values) : queueUser(values);

	const teamOptions = [
		{ value: MATCH_TEAM_BY_PREVIEW, label: 'The team I brought (matched by team preview)' },
		...(teams?.items ?? []).map((team) => ({ value: team.id, label: team.name })),
	];

	return (
		<Card>
			<CardHeader className='flex-col items-start gap-1'>
				<CardTitle>import replays</CardTitle>
				<CardDescription>
					Each game is filed under the team you brought to it and Bo3 games are grouped into one
					match. Imports wait in a queue and run in the background, so you can leave this page.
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
			{teams && teams.items.length === 0 && (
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
							description={
								foundLinks.length
									? `${formatReplayCount(foundLinks.length)} found. Private replays need the full link, including the password.`
									: 'Paste as many as you like: a list of links, a chat log or a page. Private replays need the full link, including the password.'
							}
							placeholder='https://replay.pokemonshowdown.com/gen9championsvgc2026regmcbo3-…'
							rows={8}
						/>
					) : (
						<div className='grid gap-5 sm:grid-cols-2'>
							<InputFormFieldRHF<ShowdownImportFormValues>
								name='username'
								label='Showdown name'
								description='Imports every public replay of this name in the format.'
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
						description='Replays whose six matches none of your teams are listed as failed. Pick a team to put every replay under it.'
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
