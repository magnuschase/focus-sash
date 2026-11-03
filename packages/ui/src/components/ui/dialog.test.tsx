import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from './dialog';

const ImportDialog = () => (
	<Dialog>
		<DialogTrigger>Add games</DialogTrigger>
		<DialogContent>
			<DialogTitle>import replays</DialogTitle>
			<DialogDescription>Paste replay links.</DialogDescription>
		</DialogContent>
	</Dialog>
);

describe('Dialog', () => {
	it('opens from its trigger as a labelled dialog and closes again', () => {
		render(<ImportDialog />);
		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

		fireEvent.click(screen.getByRole('button', { name: 'Add games' }));
		const dialog = screen.getByRole('dialog', { name: 'import replays' });
		expect(dialog).toHaveAccessibleDescription('Paste replay links.');

		fireEvent.click(screen.getByRole('button', { name: 'Close' }));
		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
	});
});
