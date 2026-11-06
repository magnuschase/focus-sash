import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { TagInputFormField, type ITagInputFormFieldProps } from './TagInputFormField';

/** The field holding its value, as a form does. */
const Controlled = (props: ITagInputFormFieldProps) => {
	const [value, setValue] = useState(props.value);
	return <TagInputFormField {...props} value={value} onChange={setValue} />;
};

const meta = {
	title: 'Form/TagInputFormField',
	component: TagInputFormField,
	render: (args) => <Controlled {...args} />,
	args: {
		name: 'showdownNames',
		label: 'Showdown names',
		placeholder: 'Type a name and press Enter',
		value: ['Trainer Red'],
		onChange: () => undefined,
		error: null,
		suggestions: ['Trainer Red', 'redvgc', 'Red Alt'],
	},
} satisfies Meta<typeof TagInputFormField>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Free text turned into tags, with suggestions. */
export const Names: Story = {};
