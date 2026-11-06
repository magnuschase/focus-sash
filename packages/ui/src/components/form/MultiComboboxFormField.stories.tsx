import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { MultiComboboxFormField, type MultiComboboxFormFieldProps } from './MultiComboboxFormField';

const SPECIES = [
	'Amoonguss',
	'Basculegion',
	'Charizard',
	'Garchomp',
	'Gholdengo',
	'Incineroar',
	'Kingambit',
	'Pelipper',
	'Sneasler',
	'Torkoal',
].map((name) => ({ value: name.toLowerCase(), label: name }));

/** The field holding its value, as a form does. */
const Controlled = (props: MultiComboboxFormFieldProps) => {
	const [value, setValue] = useState(props.value);
	return <MultiComboboxFormField {...props} value={value} onChange={setValue} />;
};

const meta = {
	title: 'Form/MultiComboboxFormField',
	component: MultiComboboxFormField,
	render: (args) => <Controlled {...args} />,
	args: {
		name: 'opponentSpecies',
		label: 'Opponent team has',
		placeholder: 'Any Pokémon',
		options: SPECIES,
		value: ['incineroar', 'amoonguss'],
		onChange: () => undefined,
		error: null,
	},
} satisfies Meta<typeof MultiComboboxFormField>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Several picks, in the order they were picked. */
export const Picked: Story = {};

/** Picks as removable pills under the field, e.g. tags. */
export const AsPills: Story = { args: { showSelectedAsPills: true } };

/** Once the limit is reached the other options are disabled. */
export const AtMost: Story = { args: { max: 2 } };
