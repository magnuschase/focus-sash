'use client';

import { GridBackground, WavesBackground } from '@focus-sash/ui';
import { useCursorEffect } from '@/lib/cursorEffect/useCursorEffect';
import { CursorEffectToggle } from './CursorEffectToggle';

/**
 * A page's animated background (the grid, or the waves of the sign-in page) and, where there is a
 * mouse, the switch for how it follows the cursor. Touch screens never get the cursor effect: it
 * would follow every scroll.
 */
export const PageBackground = ({ variant }: { variant: 'grid' | 'waves' }) => {
	const { hasMouse, on, setOn } = useCursorEffect();
	const Background = variant === 'waves' ? WavesBackground : GridBackground;
	return (
		<>
			<Background cursorEffect={hasMouse && on} />
			{hasMouse && <CursorEffectToggle on={on} onChange={setOn} />}
		</>
	);
};
