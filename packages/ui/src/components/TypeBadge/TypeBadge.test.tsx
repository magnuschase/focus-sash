import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TypeBadge } from './TypeBadge';

describe('TypeBadge', () => {
	it('shows the type name with its icon, tinted with the type colour', () => {
		render(<TypeBadge type='Steel' />);

		const badge = screen.getByText('Steel');
		expect(badge).toHaveStyle({ borderColor: '#74b0cb66' });
		expect(badge).toContainHTML('<circle cx="128" cy="128" r="128" fill="#74b0cb"></circle>');
	});

	it('falls back to a plain badge for types it has no icon for', () => {
		render(<TypeBadge type='???' />);

		const badge = screen.getByText('???');
		expect(badge).not.toHaveAttribute('style');
		expect(badge.innerHTML).toBe('???');
	});
});
