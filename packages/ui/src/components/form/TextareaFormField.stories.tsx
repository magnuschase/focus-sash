import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { TextareaFormField, type ITextareaFormFieldProps } from './TextareaFormField';

/** The field holding its value, as a form does. */
const Controlled = (props: ITextareaFormFieldProps) => {
	const [value, setValue] = useState(props.value);
	return <TextareaFormField {...props} value={value} onChange={setValue} />;
};

const meta = {
	title: 'Form/TextareaFormField',
	component: TextareaFormField,
	render: (args) => <Controlled {...args} />,
	args: {
		name: 'notes',
		label: 'Notes on this team',
		placeholder: 'Their usual leads, speed tiers, items to watch out for…',
		value: '',
		onChange: () => undefined,
		error: null,
		rows: 4,
	},
} satisfies Meta<typeof TextareaFormField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

/** With a limit it counts the characters left. */
export const WithLimit: Story = {
	args: { value: 'Torkoal sets sun; Venusaur sweeps.', maxLength: 500 },
};
