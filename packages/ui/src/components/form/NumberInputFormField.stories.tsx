import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { NumberInputFormField, type INumberInputFormFieldProps } from './NumberInputFormField';

/** The field holding its value, as a form does. */
const Controlled = (props: INumberInputFormFieldProps) => {
	const [value, setValue] = useState(props.value);
	return <NumberInputFormField {...props} value={value} onChange={setValue} />;
};

const meta = {
	title: 'Form/NumberInputFormField',
	component: NumberInputFormField,
	render: (args) => <Controlled {...args} />,
	args: {
		name: 'tagThreshold',
		label: 'Threshold',
		value: 3,
		onChange: () => undefined,
		error: null,
		min: 1,
		max: 120,
	},
} satisfies Meta<typeof NumberInputFormField>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Steps with its buttons or the arrow keys, within its range. */
export const InRange: Story = {};
