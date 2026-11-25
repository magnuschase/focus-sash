'use client';

import {
	MATCH_SOURCE,
	type Team,
	type TeamFile,
	type VsRecorderExport,
} from '@focus-sash/contracts';
import { useTeamFile, useVsRecorderExport } from '@focus-sash/hooks';
import {
	Button,
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
	Spinner,
	toast,
	ToggleGroupFormField,
} from '@focus-sash/ui';
import { Copy, Download } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { MATCH_SOURCE_LABEL } from '@/lib/matchSourceLabel';

const FORMAT = { App: 'focus-sash', VsRecorder: 'vs-recorder' } as const;
type ExportFormat = (typeof FORMAT)[keyof typeof FORMAT];

const FORMAT_OPTIONS = [
	{ value: FORMAT.App, label: 'Focus Sash' },
	{ value: FORMAT.VsRecorder, label: 'VS Recorder' },
];

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

/** Saves text as a file in the browser's downloads. */
const saveFile = (name: string, text: string) => {
	const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
	const link = document.createElement('a');
	link.href = url;
	link.download = name;
	link.click();
	URL.revokeObjectURL(url);
};

/** What a team file holds: its matches by source, tournaments, planned teams and archetypes. */
const TeamFileSummary = ({ file }: { file: TeamFile }) => (
	<div className='flex flex-col gap-3 text-sm'>
		<p className='font-mono'>
			{[
				...Object.values(MATCH_SOURCE).flatMap((source) => {
					const count = file.matches.filter((match) => match.source === source).length;
					return count ? [`${count} ${MATCH_SOURCE_LABEL[source]}`] : [];
				}),
				plural(file.tournaments.length, 'tournament', 'tournaments'),
				plural(file.plannedOpponents.length, 'planned team', 'planned teams'),
				plural(file.archetypes.length, 'archetype', 'archetypes'),
			].join(' · ')}
		</p>
		<p className='text-muted'>
			Everything noted about the team: its paste, every match with its sets, picks, megas, notes and
			tags, the tournaments and your names. Import it again on the import page; its history of
			changes stays here.
		</p>
	</div>
);

/** What a VS Recorder export holds, and what its format has no place for. */
const VsRecorderSummary = ({ data }: { data: VsRecorderExport }) => (
	<div className='flex flex-col gap-3 text-sm'>
		<p className='font-mono'>
			{[
				plural(data.replays.length, 'replay', 'replays'),
				plural(data.matches.length, 'Bo3 set', 'Bo3 sets'),
				plural(data.opponentPlans.length, 'planned team', 'planned teams'),
			].join(' · ')}
		</p>
		{!data.team.pokepaste && (
			<p role='alert' className='rounded-lg border border-danger/40 bg-danger/10 px-4 py-3'>
				VS Recorder only imports a team with its pokepaste link, and this one was imported from
				text. Upload it to PokePaste first, from the settings in its members tab.
			</p>
		)}
		<p className='text-muted'>
			A JSON file VS Recorder imports as a team: its replays with their battle logs, Bo3 sets with
			their notes and tags, and the planned teams you imported from a pokepaste. Left out: matches
			without a replay (noted by hand or from Limitless) and planned teams without a pokepaste link.
		</p>
	</div>
);

/**
 * The team as a file, opened by `children`: in the app's own format with everything noted about it,
 * or in VS Recorder's. Then a JSON file to download or copy.
 */
export const TeamExportDialog = ({ team, children }: { team: Team; children: ReactNode }) => {
	const [open, setOpen] = useState(false);
	const [format, setFormat] = useState<ExportFormat>(FORMAT.App);
	const teamFile = useTeamFile(team.id, open && format === FORMAT.App);
	const vsRecorder = useVsRecorderExport(team.id, open && format === FORMAT.VsRecorder);
	const { data, isError } = format === FORMAT.App ? teamFile : vsRecorder;
	const json = data ? JSON.stringify(data, null, 2) : null;
	const fileName = `${team.name.replace(/[^a-z0-9]+/gi, '_')}_${format}.json`;

	const copy = async () => {
		if (!json) {
			return;
		}
		try {
			await navigator.clipboard.writeText(json);
			toast.success('Copied the export');
		} catch {
			toast.error('The browser would not copy it: download the file instead');
		}
	};

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger asChild>{children}</DialogTrigger>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>export the team</DialogTitle>
					<DialogDescription>
						As a JSON file: to keep, to import here into another account, or for VS Recorder.
					</DialogDescription>
				</DialogHeader>
				<ToggleGroupFormField<ExportFormat>
					name='exportFormat'
					label='Format'
					options={FORMAT_OPTIONS}
					value={format}
					onChange={(value) => value && setFormat(value)}
					error={null}
				/>
				{isError && (
					<p role='alert' className='text-sm text-danger'>
						The team could not be exported. Try again.
					</p>
				)}
				{!data && !isError && <Spinner className='mx-auto size-6' />}
				{teamFile.data && format === FORMAT.App && <TeamFileSummary file={teamFile.data} />}
				{vsRecorder.data && format === FORMAT.VsRecorder && (
					<VsRecorderSummary data={vsRecorder.data} />
				)}
				<DialogFooter>
					<Button
						variant='ghost'
						disabled={!json}
						onClick={() => {
							copy().catch(() => undefined);
						}}
					>
						<Copy aria-hidden />
						Copy JSON
					</Button>
					<Button
						variant='primary'
						disabled={!json}
						onClick={() => json && saveFile(fileName, json)}
					>
						<Download aria-hidden />
						Download
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
};
