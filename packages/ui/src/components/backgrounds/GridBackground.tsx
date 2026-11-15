'use client';

import ShapeGrid from '../../react-bits/ShapeGrid/ShapeGrid';
import { cn } from '../../lib/cn';

/**
 * Subtle animated square grid (React Bits ShapeGrid) behind dashboard content; the cells near the
 * cursor light up unless `cursorEffect` is off. It is as tall as the largest viewport, so a phone's
 * browser bars showing and hiding on scroll do not resize it.
 */
export const GridBackground = ({
	cursorEffect = true,
	className,
}: {
	cursorEffect?: boolean;
	className?: string;
}) => (
	<div
		aria-hidden
		className={cn('pointer-events-none fixed inset-x-0 top-0 -z-10 h-lvh', className)}
	>
		<ShapeGrid
			shape='square'
			cellSize={44}
			direction='diagonal'
			clickCascade={false}
			speed={0.25}
			lineColor='#1d1d23'
			hoverColor={cursorEffect ? '#8b5cf6' : 'transparent'}
			hoverFillColor={cursorEffect ? '#241d38' : 'transparent'}
			opacity={0.9}
			backgroundColor='#0d0d10'
		/>
	</div>
);
