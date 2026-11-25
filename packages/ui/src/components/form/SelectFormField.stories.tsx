import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState, type ComponentProps } from 'react';
import { SelectFormField } from './SelectFormField';

const FORMATS = [
	{ value: 'regmc', label: 'Champions Reg M-C' },
	{ value: 'regmb', label: 'Champions Reg M-B' },
	{ value: 'regma', label: 'Champions Reg M-A' },
];

type Props = ComponentProps<typeof SelectFormField>;

/** The field holding its value, as a form does. */
const Controlled = (props: Props) => {
	const [value, setValue] = useState(props.value);
	return <SelectFormField {...props} value={value} onChange={setValue} />;
};

const meta = {
	title: 'Form/SelectFormField',
	component: SelectFormField,
	render: (args) => <Controlled {...args} />,
	args: {
		name: 'formatId',
		label: 'Format',
		placeholder: 'Pick a format',
		options: FORMATS,
		value: undefined,
		onChange: () => undefined,
		error: null,
	},
} satisfies Meta<typeof SelectFormField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};
export const Picked: Story = { args: { value: 'regmc' } };
export const WithError: Story = { args: { error: 'Pick a format' } };
/** A filter: a clear button in place of the chevron takes it back to its first option. */
export const WithResetValue: Story = {
	args: {
		options: [{ value: 'all', label: 'Every format' }, ...FORMATS],
		resetValue: 'all',
		value: 'regmb',
	},
};
