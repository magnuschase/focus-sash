import { IMPORT_JOB_KIND, IMPORT_JOB_STATUS, type ImportJob } from '@focus-sash/contracts';
import { importKeys } from '@focus-sash/hooks';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useMemo } from 'react';
import { AbsoluteFill, Sequence, interpolate, useCurrentFrame } from 'remotion';
import { ImportProgressCard } from '@/components/Showdown/ImportProgressCard';
import { AppWindow } from '../app/AppWindow';
import type { IScript } from '../app/Script.interface';
import { useDemo } from '../app/useDemo';
import { Caption } from '../components/Caption';
import { STAGE } from '../components/Feature';
import { Rise } from '../components/Rise';
import { ease } from '../lib/ease';
import { MatchesPage } from './pages';

const REPLAYS = 243;
const JOB_ID = 'demo';
const STARTED = '2026-12-28T18:00:00.000Z';
const IMPORTED_AT = 170;

const SCRIPT: IScript = {
	shots: [
		{ at: 0, scroll: 452 },
		{ at: 90, length: 210, scroll: 1130 },
	],
	reveals: [{ from: 14, target: 'main article', step: 12 }],
};

/** The app's import card, with as many replays read as the frame says. */
const Import = ({ processed }: { processed: number }) => {
	const client = useMemo(() => {
		const done = processed === REPLAYS;
		const filled = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
		filled.setQueryData<ImportJob>(importKeys.detail(JOB_ID), {
			id: JOB_ID,
			kind: IMPORT_JOB_KIND.ShowdownReplays,
			status: done ? IMPORT_JOB_STATUS.Succeeded : IMPORT_JOB_STATUS.Running,
			teamId: null,
			total: REPLAYS,
			processed,
			imported: processed,
			skipped: 0,
			failed: 0,
			error: null,
			createdAt: STARTED,
			startedAt: STARTED,
			finishedAt: done ? STARTED : null,
		});
		return filled;
	}, [processed]);
	return (
		<QueryClientProvider key={processed} client={client}>
			<ImportProgressCard jobId={JOB_ID} />
		</QueryClientProvider>
	);
};

export const ReplaysScene = () => {
	const frame = useCurrentFrame();
	const { teamId } = useDemo();
	const processed = Math.round(
		interpolate(frame, [34, IMPORTED_AT - 20], [0, REPLAYS], {
			extrapolateLeft: 'clamp',
			extrapolateRight: 'clamp',
		})
	);
	const away = ease(frame, IMPORTED_AT + 6, 34, 'inOut');
	return (
		<AbsoluteFill>
			<Caption
				className='top-[58px] left-[100px]'
				title='Import your replays.'
				detail='Paste as many links as you want. Picks, leads, megas and results get filled in for you.'
			/>
			<Rise className='top-[400px] left-[260px]' at={8}>
				<div
					className='app-window w-[700px] origin-top-left font-mono text-base'
					style={{
						opacity: 1 - away,
						transform: `translateY(${-away * 160}px) scale(${2 - away * 0.2})`,
					}}
				>
					<Import processed={processed} />
				</div>
			</Rise>
			<Sequence from={IMPORTED_AT} layout='none'>
				<Rise className='top-[248px] left-[100px]' at={8}>
					<AppWindow
						page={MatchesPage}
						route={`/teams/${teamId}/matches`}
						script={SCRIPT}
						{...STAGE}
					/>
				</Rise>
			</Sequence>
		</AbsoluteFill>
	);
};
