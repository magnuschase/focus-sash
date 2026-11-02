import type { ComponentProps } from 'react';
import { cn } from '../../lib/cn';

/** Small uppercase monospace label used for section captions ("QUICK PARSE REPLAY", "FOLLOWED TOURS"). */
export const MonoLabel = ({ className, ...props }: ComponentProps<'span'>) => (
	<span
		className={cn('font-mono text-xs tracking-[0.14em] text-muted uppercase', className)}
		{...props}
	/>
);
