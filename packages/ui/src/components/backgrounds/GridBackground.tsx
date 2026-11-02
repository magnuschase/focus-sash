'use client';

import ShapeGrid from '../../react-bits/ShapeGrid/ShapeGrid';
import { cn } from '../../lib/cn';

/** Subtle animated square grid (React Bits ShapeGrid) behind dashboard content. */
export const GridBackground = ({ className }: { className?: string }) => (
	<div aria-hidden className={cn('pointer-events-none fixed inset-0 -z-10', className)}>
		<ShapeGrid
			shape='square'
			cellSize={44}
			direction='diagonal'
			clickCascade={false}
			speed={0.25}
			lineColor='#1d1d23'
			hoverColor='#8b5cf6'
			hoverFillColor='#241d38'
			opacity={0.9}
			backgroundColor='#0d0d10'
		/>
	</div>
);
