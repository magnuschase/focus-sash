import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './button';
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from './dialog';

const meta = {
	title: 'UI/Dialog',
	component: Dialog,
} satisfies Meta<typeof Dialog>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A task of its own over the screen, e.g. exporting a team; Escape or Cancel closes it. */
export const Confirm: Story = {
	args: {
		children: (
			<>
				<DialogTrigger asChild>
					<Button>Export the team</Button>
				</DialogTrigger>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Export the team</DialogTitle>
						<DialogDescription>
							Everything noted about it, in a file you can import into another account.
						</DialogDescription>
					</DialogHeader>
					<DialogFooter>
						<DialogClose asChild>
							<Button variant='ghost'>Cancel</Button>
						</DialogClose>
						<Button variant='primary'>Download</Button>
					</DialogFooter>
				</DialogContent>
			</>
		),
	},
};
