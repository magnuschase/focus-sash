import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Progress } from './progress';

describe('Progress', () => {
	it('reports the rounded, clamped value', () => {
		render(<Progress label='Import progress' value={104.4} />);

		expect(screen.getByRole('progressbar', { name: 'Import progress' })).toHaveValue(100);
	});

	it('has no value while the amount of work is unknown', () => {
		render(<Progress label='Import progress' />);

		expect(screen.getByRole('progressbar')).not.toHaveAttribute('aria-valuenow');
	});
});
