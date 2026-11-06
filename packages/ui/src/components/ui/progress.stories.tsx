import type { Meta, StoryObj } from '@storybook/react-vite';
import { Progress } from './progress';

const meta = {
	title: 'UI/Progress',
	component: Progress,
	args: { label: 'Replays imported', value: 64 },
	argTypes: { value: { control: { type: 'range', min: 0, max: 100 } } },
} satisfies Meta<typeof Progress>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Partway: Story = {};
export const Done: Story = { args: { value: 100 } };

/** Without a value it shows work whose end is not known yet. */
export const Indeterminate: Story = { args: { value: undefined } };
