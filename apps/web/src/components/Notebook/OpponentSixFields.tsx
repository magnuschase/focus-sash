'use client';

import {
	Button,
	FieldError,
	FieldLabel,
	InputFormFieldRHF,
	MonoLabel,
	TagInputFormFieldRHF,
} from '@focus-sash/ui';
import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { Controller, useFormContext, useWatch } from 'react-hook-form';
import type { MatchNotebookFormValues } from '@/lib/schemas/matches/matchNotebookForm.schema';
import { SpeciesCombobox } from './SpeciesCombobox';

const SLOTS = [0, 1, 2, 3, 4, 5] as const;

/** One slot of their six: the Pokémon and, folded away, what is known of its set. */
const OpponentSlot = ({ slot }: { slot: (typeof SLOTS)[number] }) => {
	const { control } = useFormContext<MatchNotebookFormValues>();
	const team = useWatch({ control, name: 'opponentTeam' });
	const member = team[slot];
	const hasSet = Boolean(
		member && (member.item || member.ability || member.nature || member.moves.length)
	);
	const [open, setOpen] = useState(hasSet);
	const taken = team.flatMap((other, index) =>
		index !== slot && other.mon ? [other.mon.speciesId] : []
	);
	const id = `opponentTeam.${slot}.mon`;

	return (
		<div className='flex flex-col gap-2 rounded-lg bg-surface-raised p-3'>
			<FieldLabel htmlFor={id}>{`#${slot + 1}`}</FieldLabel>
			<Controller
				control={control}
				name={`opponentTeam.${slot}.mon`}
				render={({ field, fieldState }) => (
					<>
						<SpeciesCombobox
							id={id}
							value={field.value}
							onChange={field.onChange}
							taken={taken}
							invalid={fieldState.invalid}
						/>
						{fieldState.error && <FieldError errors={[fieldState.error]} />}
					</>
				)}
			/>
			{member?.mon && (
				<Button
					type='button'
					size='sm'
					variant='ghost'
					aria-expanded={open}
					className='self-start px-1'
					onClick={() => setOpen((current) => !current)}
				>
					<ChevronDown aria-hidden className={open ? 'rotate-180' : undefined} />
					{hasSet ? 'Set' : 'Add its set'}
				</Button>
			)}
			{member?.mon && open && (
				<div className='flex flex-col gap-3'>
					<InputFormFieldRHF<MatchNotebookFormValues>
						name={`opponentTeam.${slot}.item`}
						label='Item'
						autocomplete={false}
					/>
					<InputFormFieldRHF<MatchNotebookFormValues>
						name={`opponentTeam.${slot}.ability`}
						label='Ability'
						autocomplete={false}
					/>
					<InputFormFieldRHF<MatchNotebookFormValues>
						name={`opponentTeam.${slot}.nature`}
						label='Nature'
						placeholder='e.g. Adamant'
						autocomplete={false}
					/>
					<TagInputFormFieldRHF<MatchNotebookFormValues>
						name={`opponentTeam.${slot}.moves`}
						label='Moves'
						placeholder='Up to four'
					/>
				</div>
			)}
		</div>
	);
};

/** The opponent's six in team preview order, each with what was seen of its set. */
export const OpponentSixFields = () => (
	<section className='flex flex-col gap-3'>
		<MonoLabel>Their six</MonoLabel>
		<div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-3'>
			{SLOTS.map((slot) => (
				<OpponentSlot key={slot} slot={slot} />
			))}
		</div>
	</section>
);
