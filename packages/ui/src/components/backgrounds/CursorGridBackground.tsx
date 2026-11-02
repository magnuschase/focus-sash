'use client';

import type { ReactNode } from 'react';
import CursorGrid from '../../react-bits/CursorGrid/CursorGrid';
import { cn } from '../../lib/cn';

/** Grid that lights up around the cursor (React Bits CursorGrid); used for empty states. */
export const CursorGridBackground = ({
	children,
	className,
}: {
	children?: ReactNode;
	className?: string;
}) => (
	<div className={cn('relative overflow-hidden rounded-card border border-border/70', className)}>
		<CursorGrid
			cellSize={36}
			color='#a78bfa'
			gridColor='#25252c'
			maxOpacity={0.5}
			className='absolute inset-0'
		/>
		<div className='relative'>{children}</div>
	</div>
);
