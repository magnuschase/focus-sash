import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SelectFormField } from './SelectFormField';

const OPTIONS = [
	{ value: 'all', label: 'All results' },
	{ value: 'WIN', label: 'Wins' },
	{ value: 'LOSS', label: 'Losses' },
];

const field = (value: string, onChange = vi.fn()) => (
	<SelectFormField
		name='result'
		label='Result'
		options={OPTIONS}
		resetValue='all'
		value={value}
		onChange={onChange}
		error={null}
	/>
);

describe('SelectFormField', () => {
	it('goes back to its reset value with the button in place of its chevron', () => {
		const onChange = vi.fn();
		const { rerender } = render(field('WIN', onChange));

		fireEvent.click(screen.getByRole('button', { name: 'Clear result' }));
		expect(onChange).toHaveBeenCalledWith('all');

		rerender(field('all', onChange));
		expect(screen.queryByRole('button', { name: 'Clear result' })).not.toBeInTheDocument();
	});
});
