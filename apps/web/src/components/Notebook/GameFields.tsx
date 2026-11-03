'use client';

import { Button, TextareaFormFieldRHF, ToggleGroupFormFieldRHF } from '@focus-sash/ui';
import { Trash2 } from 'lucide-react';
import {
	NOT_FINISHED,
	type MatchNotebookFormValues,
} from '@/lib/schemas/matches/matchNotebookForm.schema';
import type { INotebookMon } from './NotebookMon.interface';
import { PickField } from './PickField';

const RESULTS = [
	{ value: 'WIN', label: 'Win' },
	{ value: 'LOSS', label: 'Loss' },
	{ value: 'TIE', label: 'Tie' },
	{ value: NOT_FINISHED, label: 'Not finished' },
];

/** One game of the match: its result, what both sides brought and the notes on it. */
export const GameFields = ({
	index,
	teamMons,
	theirSix,
	onRemove,
}: {
	index: number;
	/** The user's six to pick from. */
	teamMons: INotebookMon[];
	/** The opponent's six as noted so far. */
	theirSix: INotebookMon[];
	/** Offered on the last game of a set with more than one. */
	onRemove?: () => void;
}) => (
	<section
		aria-label={`Game ${index + 1}`}
		className='flex flex-col gap-4 rounded-xl border border-border/70 bg-background/60 p-4'
	>
		<header className='flex flex-wrap items-end justify-between gap-3'>
			<ToggleGroupFormFieldRHF<MatchNotebookFormValues>
				name={`games.${index}.result`}
				label={`Game ${index + 1}`}
				options={RESULTS}
				size='sm'
			/>
			{onRemove && (
				<Button type='button' size='sm' variant='ghost' onClick={onRemove}>
					<Trash2 aria-hidden />
					Remove game
				</Button>
			)}
		</header>
		<div className='grid gap-4 md:grid-cols-2'>
			<PickField<MatchNotebookFormValues>
				name={`games.${index}.picks`}
				label='You brought'
				mons={teamMons}
				emptyHint='The team has no Pokémon.'
			/>
			<PickField<MatchNotebookFormValues>
				name={`games.${index}.opponentPicks`}
				label='They brought'
				mons={theirSix}
				emptyHint='Note their six above to pick what they brought.'
			/>
		</div>
		<TextareaFormFieldRHF<MatchNotebookFormValues>
			name={`games.${index}.notes`}
			label='Notes'
			placeholder='Key turns, calcs, speed tiers…'
			rows={2}
		/>
	</section>
);
