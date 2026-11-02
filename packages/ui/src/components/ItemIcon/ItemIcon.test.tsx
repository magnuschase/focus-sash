import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ItemIcon } from './ItemIcon';

describe('ItemIcon', () => {
	it('cuts the icon out of the sprite sheet (16 icons per row)', () => {
		render(<ItemIcon spriteNum={242} name='Leftovers' />);

		const icon = screen.getByRole('img', { name: 'Leftovers' });
		// 242 = row 15, column 2 → 2 × 24 px, 15 × 24 px.
		expect(icon).toHaveStyle({ width: '24px', backgroundPosition: '-48px -360px' });
	});

	it('scales the sheet with the requested size', () => {
		render(<ItemIcon spriteNum={242} name='Leftovers' size={48} />);

		expect(screen.getByRole('img', { name: 'Leftovers' })).toHaveStyle({
			width: '48px',
			backgroundPosition: '-96px -720px',
			backgroundSize: '768px 2304px',
		});
	});
});
