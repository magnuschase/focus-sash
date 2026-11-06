'use client';

import { PALETTE_COLOR, type PaletteColor } from '@focus-sash/contracts';
import { cn, ToggleGroupFormField } from '@focus-sash/ui';
import { Ban } from 'lucide-react';
import {
	useController,
	useFormContext,
	type FieldPath,
	type FieldPathByValue,
	type FieldValues,
} from 'react-hook-form';
import { PALETTE_TINTS } from '@/lib/palette/paletteTints';

const NONE = 'NONE';
type Choice = PaletteColor | typeof NONE;

const OPTIONS = [
	{
		value: NONE as Choice,
		label: (
			<span title='No colour' className='flex items-center'>
				<Ban aria-hidden className='size-4 text-muted' />
				<span className='sr-only'>No colour</span>
			</span>
		),
	},
	...Object.values(PALETTE_COLOR).map((color) => ({
		value: color,
		label: (
			<span title={PALETTE_TINTS[color].label} className='flex items-center'>
				<span aria-hidden className={cn('size-4 rounded-full border', PALETTE_TINTS[color].dot)} />
				<span className='sr-only'>{PALETTE_TINTS[color].label}</span>
			</span>
		),
	})),
];

/** Picks the colour an archetype or a planned team is marked with, or none, in a form. */
export const PaletteColorField = <TFieldValues extends FieldValues>({
	name,
	label = 'Colour',
}: {
	name: FieldPathByValue<TFieldValues, PaletteColor | null> & FieldPath<TFieldValues>;
	label?: string;
}) => {
	const { control } = useFormContext<TFieldValues>();
	const { field, fieldState } = useController({ name, control });
	const value = field.value as PaletteColor | null;
	return (
		<ToggleGroupFormField<Choice>
			name={name}
			label={label}
			options={OPTIONS}
			value={value ?? NONE}
			onChange={(next) => {
				// Clicking the chosen colour keeps it; "no colour" clears it.
				if (next) {
					field.onChange(next === NONE ? null : next);
				}
			}}
			spacing={1}
			itemClassName='w-9 px-0'
			error={fieldState.error?.message ?? null}
		/>
	);
};
