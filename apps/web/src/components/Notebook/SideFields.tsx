'use client';

import { FieldError, MonoLabel } from '@focus-sash/ui';
import { useController, useFormContext } from 'react-hook-form';
import type { MatchNotebookFormValues } from '@/lib/schemas/matches/matchNotebookForm.schema';
import { MonSlot } from './MonSlot';
import type { INotebookMon } from './NotebookMon.interface';

const LEADS = [0, 1] as const;
const BACK = [2, 3] as const;

/**
 * What one side brought to a game: two leads, two in the back, and the one that mega evolved,
 * picked from those brought that hold their mega stone (`canMegaEvolve`).
 */
export const SideFields = ({
	name,
	whose,
	six,
	canMegaEvolve,
}: {
	name: `games.${number}.self` | `games.${number}.opponent`;
	/** "your" or "their", for the boxes' labels. */
	whose: string;
	/** The six to pick from. */
	six: INotebookMon[];
	canMegaEvolve: (mon: INotebookMon) => boolean;
}) => {
	const { control } = useFormContext<MatchNotebookFormValues>();
	const { field, fieldState } = useController({ control, name });
	const { slots, mega, megaTurn } = field.value;
	const monOf = (speciesId: string): INotebookMon | null =>
		speciesId
			? (six.find((mon) => mon.speciesId === speciesId) ?? {
					speciesId,
					name: speciesId,
					spriteId: null,
				})
			: null;
	const brought = slots.flatMap((speciesId) => monOf(speciesId) ?? []);
	// The mega noted already stays offered, e.g. from a replay whose items are unknown.
	const megaOptions = brought.filter((mon) => canMegaEvolve(mon) || mon.speciesId === mega);
	const setSlot = (index: number, speciesId: string) => {
		const next = slots.map((current, at) => (at === index ? speciesId : current));
		field.onChange(
			next.includes(mega)
				? { slots: next, mega, megaTurn }
				: { slots: next, mega: '', megaTurn: null }
		);
	};
	const box = (index: number, role: string) => (
		<MonSlot
			key={index}
			label={`${whose} ${role}`}
			value={monOf(slots[index] ?? '')}
			options={six}
			taken={slots.filter((speciesId, at) => at !== index && speciesId)}
			emptyHint={
				whose === 'your' ? 'The team has no Pokémon.' : 'Note the opponent team above first.'
			}
			onChange={(speciesId) => setSlot(index, speciesId)}
		/>
	);

	return (
		<div className='flex flex-col gap-1.5'>
			<div className='flex flex-wrap items-end gap-4'>
				<span className='flex flex-col gap-1.5'>
					<MonoLabel>Lead</MonoLabel>
					<span className='flex gap-1.5'>
						{LEADS.map((index) => box(index, `lead ${index + 1}`))}
					</span>
				</span>
				<span className='flex flex-col gap-1.5'>
					<MonoLabel>Back</MonoLabel>
					<span className='flex gap-1.5'>
						{BACK.map((index) => box(index, `back ${index - 1}`))}
					</span>
				</span>
				<span aria-hidden className='mb-1 h-10 w-px bg-border' />
				<span className='flex flex-col gap-1.5'>
					<MonoLabel>Mega</MonoLabel>
					<MonSlot
						label={`${whose} mega evolution`}
						value={monOf(mega)}
						options={megaOptions}
						emptyHint='None of the Pokémon brought holds its mega stone.'
						mega
						// The recorded turn belongs to the mega it was recorded for.
						onChange={(speciesId) =>
							field.onChange({
								slots,
								mega: speciesId,
								megaTurn: speciesId === mega ? megaTurn : null,
							})
						}
					/>
				</span>
			</div>
			{fieldState.error && <FieldError errors={[fieldState.error]} />}
		</div>
	);
};
