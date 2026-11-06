import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { ComboboxFormField, type ComboboxFormFieldProps } from './ComboboxFormField';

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
const Controlled = (props: ComboboxFormFieldProps) => {
	const [value, setValue] = useState(props.value);
	return <ComboboxFormField {...props} value={value} onChange={setValue} />;
};

const meta = {
	title: 'Form/ComboboxFormField',
	component: ComboboxFormField,
	render: (args) => <Controlled {...args} />,
	args: {
		name: 'species',
		label: 'Pokémon',
		placeholder: 'Pick a Pokémon',
		searchPlaceholder: 'Search the dex…',
		emptyLabel: 'No Pokémon is called that',
		options: SPECIES,
		value: undefined,
		onChange: () => undefined,
		error: null,
	},
} satisfies Meta<typeof ComboboxFormField>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A long list to search, e.g. the dex. */
export const Searchable: Story = {};
export const Clearable: Story = { args: { value: 'incineroar', clearable: true } };
