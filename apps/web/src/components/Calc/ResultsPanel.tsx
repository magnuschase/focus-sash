'use client';

import type { ICalcResult } from '@focus-sash/calc';
import { Button, Card, MonoLabel, Spinner, cn, toast } from '@focus-sash/ui';
import { Copy, NotebookPen } from 'lucide-react';
import { useState } from 'react';

export interface ISelectedMove {
	side: 0 | 1;
	index: number;
}

/** Both Pokémon's moves with their damage, and the one picked in detail below them. */
export const ResultsPanel = ({
	result,
	names,
	shown,
	locked,
	onSelect,
	saveLabel,
	onSaveResult,
}: {
	result: ICalcResult;
	names: [string, string];
	shown: ISelectedMove;
	locked: ISelectedMove | null;
	onSelect: (move: ISelectedMove) => void;
	saveLabel?: string | undefined;
	/** Offers to keep the result shown, e.g. in a game's notes. */
	onSaveResult?: ((summary: string) => unknown) | undefined;
}) => {
	const detail = result.moves[shown.side][shown.index];
	const [isSaving, setIsSaving] = useState(false);
	const save = async (summary: string) => {
		setIsSaving(true);
		try {
			await Promise.resolve(onSaveResult?.(summary));
		} finally {
			setIsSaving(false);
		}
	};
	const copy = () => {
		if (detail) {
			navigator.clipboard
				.writeText(detail.summary)
				.then(() => toast.success('Copied the result'))
				.catch(() => toast.error('Could not copy the result'));
		}
	};

	return (
		<Card className='flex flex-col gap-4 p-4 sm:p-4'>
			<div className='grid gap-4 md:grid-cols-2'>
				{([0, 1] as const).map((side) => (
					<div key={side} className='flex min-w-0 flex-col gap-1'>
						<MonoLabel className='truncate'>{`${names[side]}'s moves`}</MonoLabel>
						{result.moves[side].map((move, index) => {
							const isShown = shown.side === side && shown.index === index;
							const isLocked = locked?.side === side && locked.index === index;
							return (
								<button
									key={index}
									type='button'
									aria-pressed={isShown}
									title={isLocked ? 'Shown until you click it again' : 'Show this move in detail'}
									className={cn(
										'flex items-center justify-between gap-3 rounded-lg border border-border bg-background px-3 py-1.5 text-left text-sm transition-colors hover:border-accent/60',
										isShown && 'border-accent/60 bg-accent-muted',
										isLocked && 'ring-1 ring-accent/60'
									)}
									onClick={() => onSelect({ side, index })}
								>
									<span className='min-w-0 truncate'>{move.moveName}</span>
									<span className='shrink-0 font-mono text-xs text-muted'>{move.percentText}</span>
								</button>
							);
						})}
					</div>
				))}
			</div>
			{detail && (
				<div className='flex flex-col items-center gap-1 text-center'>
					<button
						type='button'
						title='Click to copy'
						className='font-heading text-base sm:text-lg'
						onClick={copy}
					>
						{detail.summary}
					</button>
					<p className='font-mono text-xs break-words text-muted'>{detail.rollsText}</p>
					<span className='mt-1 flex flex-wrap justify-center gap-2'>
						<Button type='button' size='sm' variant='outline' onClick={copy}>
							<Copy aria-hidden />
							Copy
						</Button>
						{onSaveResult && (
							<Button
								type='button'
								size='sm'
								variant='outline'
								disabled={isSaving}
								onClick={() => {
									save(detail.summary).catch(() => undefined);
								}}
							>
								{isSaving ? <Spinner /> : <NotebookPen aria-hidden />}
								{saveLabel ?? 'Save'}
							</Button>
						)}
					</span>
				</div>
			)}
		</Card>
	);
};
