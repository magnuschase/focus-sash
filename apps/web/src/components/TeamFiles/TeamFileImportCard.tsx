'use client';

import {
	MATCH_SOURCE,
	readTeamImportFile,
	regulationCode,
	type TeamFileImport,
	type VsRecorderImport,
} from '@focus-sash/contracts';
import { useFormats, useImportTeamFile, useImportVsRecorder, useTeams } from '@focus-sash/hooks';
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
	ToggleGroupFormFieldRHF,
	toast,
} from '@focus-sash/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import { FileUp } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useRef, useState } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { MATCH_SOURCE_LABEL } from '@/lib/matchSourceLabel';
import {
	FROM_REGULATION,
	NEW_TEAM,
	TEAM_IMPORT_SOURCE,
	TeamImportFormSchema,
	type TeamImportFormValues,
	type TeamImportSource,
} from '@/lib/schemas/imports/teamImportForm.schema';

const SOURCES: Array<{ value: TeamImportSource; label: string }> = [
	{ value: TEAM_IMPORT_SOURCE.File, label: 'a file' },
	{ value: TEAM_IMPORT_SOURCE.Code, label: 'VS Recorder code' },
];
const ALL_TEAMS = { page: 1, pageSize: 100 } as const;

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

/** What an import did, with the team it went into and what it could not bring. */
const ImportResult = ({
	result,
	onReset,
}: {
	result: TeamFileImport | VsRecorderImport;
	onReset: () => void;
}) => {
	const done = [
		'matches' in result && plural(result.matches, 'match added', 'matches added'),
		'skippedMatches' in result &&
			result.skippedMatches > 0 &&
			`${plural(result.skippedMatches, 'match', 'matches')} already there`,
		plural(result.plannedOpponents, 'planned team', 'planned teams'),
		'archetypes' in result && plural(result.archetypes, 'archetype', 'archetypes'),
	].filter(Boolean);
	return (
		<div className='flex flex-col gap-3 text-sm' aria-live='polite'>
			<p>
				{'Imported into '}
				<Link href={`/teams/${result.team.id}`} className='text-link hover:underline'>
					{result.team.name}
				</Link>
				{`: ${done.join(', ')}.`}
			</p>
			{result.job && (
				<p className='text-muted'>
					{`${plural(result.job.total, 'replay is', 'replays are')} being imported with their notes: follow them in the queue below.`}
				</p>
			)}
			{result.warnings.length > 0 && (
				<ul className='flex list-disc flex-col gap-1 pl-5 text-muted'>
					{result.warnings.map((warning) => (
						<li key={warning}>{warning}</li>
					))}
				</ul>
			)}
			<Button variant='ghost' className='self-start' onClick={onReset}>
				Import another
			</Button>
		</div>
	);
};

/**
 * Imports a whole team: a Focus Sash team file (everything noted about a team) or a VS Recorder team,
 * from its export or its share code, into a new team or one of the user's.
 */
export const TeamFileImportCard = () => {
	const { data: formats = [] } = useFormats();
	const { data: teams } = useTeams(ALL_TEAMS);
	const importTeamFile = useImportTeamFile();
	const importVsRecorder = useImportVsRecorder();
	const fileInput = useRef<HTMLInputElement>(null);
	const [loaded, setLoaded] = useState<{ name: string; text: string } | null>(null);
	const [result, setResult] = useState<TeamFileImport | VsRecorderImport | null>(null);
	const form = useForm<TeamImportFormValues>({
		resolver: zodResolver(TeamImportFormSchema),
		defaultValues: {
			source: TEAM_IMPORT_SOURCE.File,
			text: '',
			code: '',
			into: NEW_TEAM,
			formatId: FROM_REGULATION,
		},
	});
	const [source, text, into] = useWatch({
		control: form.control,
		name: ['source', 'text', 'into'],
	});
	const read = useMemo(() => readTeamImportFile(loaded?.text ?? text), [loaded, text]);
	const fromFile = source === TEAM_IMPORT_SOURCE.File;
	const appFile = fromFile && read?.kind === 'app' ? read.file : null;
	const vsRecorderData = fromFile && read?.kind === 'vsRecorder' ? read.data : null;
	const isVsRecorder = !fromFile || vsRecorderData !== null;

	const teamOptions = [
		{ value: NEW_TEAM, label: 'a new team from its paste' },
		...(teams?.items ?? [])
			.filter((team) => !team.archivedAt && (!appFile || team.formatId === appFile.team.formatId))
			.map((team) => ({ value: team.id, label: team.name })),
	];
	const regulation = regulationCode(vsRecorderData?.team.regulation ?? null);
	const formatOptions = [
		{
			value: FROM_REGULATION,
			label: regulation ? `its regulation (Reg ${regulation})` : 'its regulation',
		},
		...formats.map((format) => ({ value: format.id, label: format.name })),
	];

	const chooseFile = async (file: File | undefined) => {
		if (file) {
			setLoaded({ name: file.name, text: await file.text() });
			form.setValue('text', '');
		}
		// The same file can be chosen again.
		if (fileInput.current) {
			fileInput.current.value = '';
		}
	};

	const onSubmit = async ({ code, formatId }: TeamImportFormValues) => {
		const teamId = into === NEW_TEAM ? undefined : into;
		const format = formatId === FROM_REGULATION ? undefined : formatId;
		try {
			if (!fromFile) {
				setResult(await importVsRecorder.mutateAsync({ code, teamId, formatId: format }));
			} else if (appFile) {
				setResult(await importTeamFile.mutateAsync({ file: appFile, teamId }));
			} else if (vsRecorderData) {
				// Replays are read again from Showdown: their battle logs need not travel.
				const data = {
					...vsRecorderData,
					replays: vsRecorderData.replays.map((replay) => ({ ...replay, battleLog: null })),
				};
				setResult(await importVsRecorder.mutateAsync({ export: data, teamId, formatId: format }));
			} else {
				form.setError('text', { message: 'Choose a file or paste its JSON' });
				return;
			}
			toast.success('Team imported');
		} catch {
			// The hooks show the error.
		}
	};

	const reset = () => {
		setResult(null);
		setLoaded(null);
		form.reset();
	};

	return (
		<Card>
			<CardHeader className='flex-col items-start gap-1'>
				<CardTitle>import a team</CardTitle>
				<CardDescription>
					A Focus Sash team file brings everything noted about a team: its matches of every source,
					tournaments, planned teams, archetypes and your names. From VS Recorder, its export or
					share code brings the team, its replays with their notes and the opponent plans.
				</CardDescription>
			</CardHeader>
			{result ? (
				<ImportResult result={result} onReset={reset} />
			) : (
				<FormProvider {...form}>
					<form className='flex flex-col gap-4' onSubmit={form.handleSubmit(onSubmit)} noValidate>
						<ToggleGroupFormFieldRHF<TeamImportFormValues>
							name='source'
							label='From'
							options={SOURCES}
						/>
						{fromFile ? (
							<div className='flex flex-col gap-3'>
								<input
									ref={fileInput}
									type='file'
									accept='application/json,.json'
									className='hidden'
									onChange={(event) => {
										chooseFile(event.target.files?.[0]).catch(() => undefined);
									}}
								/>
								<span className='flex flex-wrap items-center gap-3'>
									<Button
										type='button'
										variant='outline'
										onClick={() => fileInput.current?.click()}
									>
										<FileUp aria-hidden />
										Choose a file
									</Button>
									{loaded && <span className='font-mono text-xs text-muted'>{loaded.name}</span>}
								</span>
								{!loaded && (
									<TextareaFormFieldRHF<TeamImportFormValues>
										name='text'
										label='Or paste its JSON'
										placeholder='{ "kind": "focus-sash.team", … } or a VS Recorder export'
										rows={4}
									/>
								)}
								{read?.kind === 'invalid' && (
									<p role='alert' className='text-sm text-danger'>
										{read.reason}
									</p>
								)}
								{appFile && (
									<p className='font-mono text-xs text-muted'>
										{[
											`Focus Sash · ${appFile.team.name}`,
											...Object.values(MATCH_SOURCE).flatMap((matchSource) => {
												const count = appFile.matches.filter(
													(match) => match.source === matchSource
												).length;
												return count ? [`${count} ${MATCH_SOURCE_LABEL[matchSource]}`] : [];
											}),
											plural(appFile.plannedOpponents.length, 'planned team', 'planned teams'),
										].join(' · ')}
									</p>
								)}
								{vsRecorderData && (
									<p className='font-mono text-xs text-muted'>
										{[
											`VS Recorder · ${vsRecorderData.team.name}`,
											plural(vsRecorderData.replays.length, 'replay', 'replays'),
											plural(
												vsRecorderData.opponentPlans.length,
												'opponent plan',
												'opponent plans'
											),
										].join(' · ')}
									</p>
								)}
							</div>
						) : (
							<InputFormFieldRHF<TeamImportFormValues>
								name='code'
								label='Share code'
								placeholder='e.g. K7M2QX'
								maxLength={6}
								autocomplete={false}
							/>
						)}
						<div className='grid gap-4 sm:grid-cols-2'>
							<SelectFormFieldRHF<TeamImportFormValues>
								name='into'
								label='Into'
								options={teamOptions}
							/>
							{isVsRecorder && into === NEW_TEAM && (
								<SelectFormFieldRHF<TeamImportFormValues>
									name='formatId'
									label='Format'
									options={formatOptions}
								/>
							)}
						</div>
						<Button
							type='submit'
							variant='primary'
							className='self-start'
							disabled={
								form.formState.isSubmitting || (fromFile && read?.kind !== 'app' && !vsRecorderData)
							}
						>
							{form.formState.isSubmitting && <Spinner className='text-white' />}
							Import the team
						</Button>
					</form>
				</FormProvider>
			)}
		</Card>
	);
};
