import type { ComponentProps } from 'react';
import { cn } from '../../lib/cn';

type StatusTone = 'accent' | 'success' | 'danger' | 'muted';

const DOT_BY_TONE: Record<StatusTone, string> = {
	accent: 'bg-accent-soft',
	success: 'bg-success',
	danger: 'bg-danger',
	muted: 'bg-subtle',
};

export type StatusPillProps = ComponentProps<'span'> & {
	tone?: StatusTone;
};

/** "● LAST UPDATED: 7 minutes ago" style pill. */
export const StatusPill = ({ tone = 'accent', className, children, ...props }: StatusPillProps) => (
	<span
		className={cn(
			'inline-flex items-center gap-2 rounded-md bg-surface-raised px-3 py-1.5 font-mono text-xs tracking-wider text-muted uppercase',
			className
		)}
		{...props}
	>
		<span aria-hidden className={cn('size-1.5 rounded-full', DOT_BY_TONE[tone])} />
		{children}
	</span>
);
