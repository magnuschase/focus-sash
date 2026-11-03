import type { ComponentProps } from 'react';
import { cn } from '../../lib/cn';

export type ProgressProps = Omit<ComponentProps<'div'>, 'children'> & {
	/** 0–100; leave it out while the amount of work is not known yet. */
	value?: number;
	label: string;
};

/** Progress bar; without a value it pulses (indeterminate). */
export const Progress = ({ value, label, className, ...props }: ProgressProps) => {
	const percent = value === undefined ? undefined : Math.min(100, Math.max(0, Math.round(value)));
	return (
		<div
			role='progressbar'
			aria-label={label}
			aria-valuemin={0}
			aria-valuemax={100}
			aria-valuenow={percent}
			className={cn('h-2 overflow-hidden rounded-full bg-surface-raised', className)}
			{...props}
		>
			<div
				className={
					percent === undefined
						? 'h-full w-1/3 animate-pulse rounded-full bg-accent'
						: 'h-full rounded-full bg-accent transition-[width] duration-500'
				}
				style={percent === undefined ? undefined : { width: `${percent}%` }}
			/>
		</div>
	);
};
