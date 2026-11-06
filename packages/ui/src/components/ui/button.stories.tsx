import type { Meta, StoryObj } from '@storybook/react-vite';
import { Plus, Upload } from 'lucide-react';
import { Button } from './button';

const meta = {
	title: 'UI/Button',
	component: Button,
	args: { children: 'Import a team', disabled: false },
	argTypes: {
		variant: {
			control: 'select',
			options: ['primary', 'secondary', 'outline', 'ghost', 'link', 'danger'],
		},
		size: { control: 'select', options: ['sm', 'md', 'lg', 'icon'] },
	},
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The default: most actions. */
export const Secondary: Story = {};

/** The one main action of a screen. */
export const Primary: Story = { args: { variant: 'primary' } };

/** Next to form fields, bordered like them. */
export const Outline: Story = { args: { variant: 'outline' } };

/** Quiet actions, e.g. in a card's header. */
export const Ghost: Story = { args: { variant: 'ghost', children: 'Collapse all' } };

export const Link: Story = { args: { variant: 'link', children: 'Manage archetypes' } };

/** Deleting, after a confirmation. */
export const Danger: Story = { args: { variant: 'danger', children: 'Delete the team' } };

export const WithIcon: Story = {
	args: {
		variant: 'primary',
		children: (
			<>
				<Plus aria-hidden />
				Add an opponent team
			</>
		),
	},
};

/** An icon alone needs a label for screen readers. */
export const IconOnly: Story = {
	args: { size: 'icon', 'aria-label': 'Upload a file', children: <Upload aria-hidden /> },
};

export const Disabled: Story = { args: { variant: 'primary', disabled: true } };
