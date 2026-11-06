import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { ToggleGroupFormField, type IToggleGroupFormFieldProps } from './ToggleGroupFormField';

type BestOf = '1' | '3';

/** The field holding its value, as a form does. */
const Controlled = (props: IToggleGroupFormFieldProps<BestOf>) => {
	const [value, setValue] = useState(props.value);
	return <ToggleGroupFormField<BestOf> {...props} value={value} onChange={setValue} />;
};

const meta = {
	title: 'Form/ToggleGroupFormField',
	component: Controlled,
	args: {
		name: 'bestOf',
		label: 'Set',
		options: [
			{ value: '1', label: 'Bo1' },
			{ value: '3', label: 'Bo3' },
		],
		value: '3',
		onChange: () => undefined,
		error: null,
	},
} satisfies Meta<typeof Controlled>;

export default meta;
type Story = StoryObj<typeof meta>;

/** One of a few options as a row of toggles. */
export const BestOfThree: Story = {};
