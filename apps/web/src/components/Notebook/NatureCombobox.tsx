'use client';

import { NATURES } from '@focus-sash/contracts';
import { Combobox } from '@focus-sash/ui';

const OPTIONS = NATURES.map(({ name, plus, minus }) => ({
	value: name,
	label: plus ? `${name} (+${plus} −${minus})` : `${name} (neutral)`,
}));

/** One of the 25 natures, shown with the stats it raises and lowers; the value is its name. */
export const NatureCombobox = ({
	value,
	onChange,
	label,
	disabled = false,
}: {
	value: string;
	onChange: (name: string) => void;
	label: string;
	disabled?: boolean;
}) => (
	<Combobox
		aria-label={label}
		multiline
		contentClassName='w-72'
		options={OPTIONS}
		value={value || undefined}
		onChange={(name) => onChange(name ?? '')}
		disabled={disabled}
		clearable
		size='sm'
		placeholder='—'
		searchPlaceholder='Search natures…'
		emptyLabel='No nature by that name'
		renderOption={(option) => <span className='break-words'>{option.label}</span>}
		// The box shows the name; the list also the stats it changes.
		renderValue={(option) => option.value}
	/>
);
