import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState, type ComponentProps } from 'react';
import { SwitchFormField } from './SwitchFormField';

type Props = ComponentProps<typeof SwitchFormField>;

/** The field holding its value, as a form does. */
const Controlled = (props: Props) => {
	const [value, setValue] = useState(props.value);
	return <SwitchFormField {...props} value={value} onChange={setValue} />;
};

const meta = {
	title: 'Form/SwitchFormField',
	component: SwitchFormField,
	render: (args) => <Controlled {...args} />,
	args: {
		name: 'followed',
		label: 'Follow the tournament',
		description: 'Its rounds are synced every 3 minutes until it ends.',
		value: true,
		onChange: () => undefined,
		error: null,
	},
} satisfies Meta<typeof SwitchFormField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const On: Story = {};
export const Off: Story = { args: { value: false } };
