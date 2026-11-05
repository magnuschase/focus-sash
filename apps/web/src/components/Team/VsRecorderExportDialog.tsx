'use client';

import type { Team } from '@focus-sash/contracts';
import { useVsRecorderExport } from '@focus-sash/hooks';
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
} from '@focus-sash/ui';
import { Copy, Download } from 'lucide-react';
import { useState, type ReactNode } from 'react';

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

/**
 * The team as a VS Recorder export, opened by `children`: what it holds, then a JSON file to
 * download or copy and import there.
 */
export const VsRecorderExportDialog = ({ team, children }: { team: Team; children: ReactNode }) => {
	const [open, setOpen] = useState(false);
	const { data, isError } = useVsRecorderExport(team.id, open);
	const json = data ? JSON.stringify(data, null, 2) : null;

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
					<DialogTitle>export for vs recorder</DialogTitle>
					<DialogDescription>
						A JSON file VS Recorder imports as a team: its replays with their battle logs, Bo3 sets
						with their notes and tags, and the planned teams you imported from a pokepaste.
					</DialogDescription>
				</DialogHeader>
				{isError && (
					<p role='alert' className='text-sm text-danger'>
						The team could not be exported. Try again.
					</p>
				)}
				{!data && !isError && <Spinner className='mx-auto size-6' />}
				{data && (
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
								VS Recorder only imports a team with its pokepaste link, and this one was imported
								from text. Import it again from its pokepast.es link first.
							</p>
						)}
						<p className='text-muted'>
							Left out: matches without a replay (noted by hand or from Limitless) and planned teams
							without a pokepaste link, as VS Recorder keeps neither.
						</p>
					</div>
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
						onClick={() =>
							json && saveFile(`${team.name.replace(/[^a-z0-9]+/gi, '_')}_vs-recorder.json`, json)
						}
					>
						<Download aria-hidden />
						Download
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
};
