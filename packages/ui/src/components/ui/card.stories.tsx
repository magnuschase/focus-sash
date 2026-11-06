import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './button';
import { Card, CardDescription, CardHeader, CardTitle } from './card';

const meta = {
	title: 'UI/Card',
	component: Card,
} satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A screen's section: a lower-case title, what it is for, its actions, then its content. */
export const WithHeader: Story = {
	args: {
		children: (
			<>
				<CardHeader className='flex-wrap justify-between gap-4'>
					<span className='flex flex-col gap-1'>
						<CardTitle>matchup planner</CardTitle>
						<CardDescription>
							The teams you expect to face: how you lead and what you keep in the back against each.
						</CardDescription>
					</span>
					<Button variant='primary'>Add an opponent team</Button>
				</CardHeader>
				<p className='rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted'>
					No opponent teams yet.
				</p>
			</>
		),
	},
};
