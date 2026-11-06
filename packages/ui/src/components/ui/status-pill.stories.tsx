import type { Meta, StoryObj } from '@storybook/react-vite';
import { StatusPill } from './status-pill';

const meta = {
	title: 'UI/StatusPill',
	component: StatusPill,
	args: { children: 'Running' },
	argTypes: { tone: { control: 'select', options: ['accent', 'success', 'danger', 'muted'] } },
} satisfies Meta<typeof StatusPill>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Accent: Story = {};
export const Success: Story = { args: { tone: 'success', children: 'Done' } };
export const Danger: Story = { args: { tone: 'danger', children: 'Failed' } };
export const Muted: Story = { args: { tone: 'muted', children: 'Queued' } };
