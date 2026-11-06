import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './button';
import { toast, Toaster } from './sonner';

/** The toaster with buttons raising each kind of toast. */
const Toasts = () => (
	<>
		<Toaster />
		<span className='flex flex-wrap gap-2'>
			<Button onClick={() => toast.success('Tags saved')}>Success</Button>
			<Button
				onClick={() => toast.error('This match was saved somewhere else since you opened it.')}
			>
				Error
			</Button>
			<Button onClick={() => toast('Import queued: 12 replays')}>Message</Button>
		</span>
	</>
);

const meta = {
	title: 'UI/Toast',
	component: Toasts,
} satisfies Meta<typeof Toasts>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Mutation results: successes confirm, errors from the API say what went wrong. */
export const Kinds: Story = {};
