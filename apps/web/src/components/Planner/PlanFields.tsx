'use client';

import { Button, FieldError, MonoLabel, TextareaFormFieldRHF } from '@focus-sash/ui';
import { Trash2 } from 'lucide-react';
import { useController, useFormContext } from 'react-hook-form';
import type { PlannedOpponentFormValues } from '@/lib/schemas/planner/plannedOpponentForm.schema';
import { MonSlot } from '../Notebook/MonSlot';
import type { INotebookMon } from '../Notebook/NotebookMon.interface';
import { PlanLinksFields } from './PlanLinksFields';

const LEADS = [0, 1] as const;
const BACK = [2, 3] as const;

/**
 * One plan against the opposing team: two leads and two in the back from the team, notes, and
 * replays and videos of the matchup.
 */
export const PlanFields = ({
	index,
	teamSix,
	onRemove,
}: {
	index: number;
	teamSix: INotebookMon[];
	onRemove: () => void;
}) => {
	const { control } = useFormContext<PlannedOpponentFormValues>();
	const { field, fieldState } = useController({ control, name: `plans.${index}.slots` });
	const slots = field.value;
	const monOf = (speciesId: string): INotebookMon | null =>
		speciesId
			? (teamSix.find((mon) => mon.speciesId === speciesId) ?? {
					speciesId,
					name: speciesId,
					spriteId: null,
				})
			: null;
	const box = (slot: number, role: string) => (
		<MonSlot
			key={slot}
			label={`Plan ${index + 1}: ${role}`}
			value={monOf(slots[slot] ?? '')}
			options={teamSix}
			taken={slots.filter((speciesId, at) => at !== slot && speciesId)}
			emptyHint='The team has no Pokémon.'
			onChange={(speciesId) =>
				field.onChange(slots.map((current, at) => (at === slot ? speciesId : current)))
			}
		/>
	);

	return (
		<fieldset className='flex flex-col gap-3 rounded-xl border border-border/70 bg-background/60 p-4'>
			<div className='flex items-center justify-between gap-3'>
				<legend className='font-heading text-sm'>{`Plan ${index + 1}`}</legend>
				<Button
					type='button'
					size='sm'
					variant='ghost'
					aria-label={`Remove plan ${index + 1}`}
					onClick={onRemove}
				>
					<Trash2 aria-hidden />
					Remove
				</Button>
			</div>
			<div className='grid gap-4 md:grid-cols-[auto_minmax(0,1fr)]'>
				<div className='flex flex-col gap-1.5'>
					<div className='flex flex-wrap items-end gap-4'>
						<span className='flex flex-col gap-1.5'>
							<MonoLabel>Lead</MonoLabel>
							<span className='flex gap-1.5'>
								{LEADS.map((slot) => box(slot, `lead ${slot + 1}`))}
							</span>
						</span>
						<span className='flex flex-col gap-1.5'>
							<MonoLabel>Back</MonoLabel>
							<span className='flex gap-1.5'>
								{BACK.map((slot) => box(slot, `back ${slot - 1}`))}
							</span>
						</span>
					</div>
					{fieldState.error && <FieldError errors={[fieldState.error]} />}
				</div>
				<TextareaFormFieldRHF<PlannedOpponentFormValues>
					name={`plans.${index}.notes`}
					label='Game plan'
					placeholder='Win condition, what to watch out for, key calcs…'
					rows={3}
				/>
			</div>
			<PlanLinksFields index={index} />
		</fieldset>
	);
};
