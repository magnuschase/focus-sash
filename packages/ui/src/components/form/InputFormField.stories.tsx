import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { InputFormField, type IInputFormFieldProps } from './InputFormField';

/** The field holding its value, as a form does. */
const Controlled = (props: IInputFormFieldProps) => {
	const [value, setValue] = useState(props.value);
	return <InputFormField {...props} value={value} onChange={setValue} />;
};

const meta = {
	title: 'Form/InputFormField',
	component: InputFormField,
	render: (args) => <Controlled {...args} />,
	args: {
		name: 'teamName',
		label: 'Name',
		placeholder: 'e.g. Sand Balance',
		value: '',
		onChange: () => undefined,
		error: null,
		maxLength: 60,
	},
} satisfies Meta<typeof InputFormField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};
export const WithDescription: Story = {
	args: { description: 'Shown in the team switcher and the exports.' },
};
export const WithTooltip: Story = {
	args: { tooltip: 'Leave it empty to take the paste’s title.' },
};

/** An error replaces the description and marks the input. */
export const WithError: Story = { args: { value: 'x'.repeat(61), error: 'At most 60 characters' } };
export const Disabled: Story = { args: { value: 'Sand Balance', disabled: true } };
