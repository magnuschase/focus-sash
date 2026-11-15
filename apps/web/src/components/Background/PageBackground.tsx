'use client';

import { GridBackground, WavesBackground } from '@focus-sash/ui';
import { useCursorEffect } from '@/lib/cursorEffect/useCursorEffect';

/**
 * A page's animated background: the grid, or the waves of the sign-in page. It follows the cursor
 * where there is a mouse, unless the user turned that off on their account page; touch screens never
 * get the cursor effect, since it would follow every scroll.
 */
export const PageBackground = ({ variant }: { variant: 'grid' | 'waves' }) => {
	const { hasMouse, on } = useCursorEffect();
	const Background = variant === 'waves' ? WavesBackground : GridBackground;
	return <Background cursorEffect={hasMouse && on} />;
};
