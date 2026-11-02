import type { ComponentProps } from 'react';
import { cn } from '../../lib/cn';

export const Card = ({ className, ...props }: ComponentProps<'section'>) => (
	<section
		className={cn('rounded-card border border-border/70 bg-surface p-6 sm:p-8', className)}
		{...props}
	/>
);

export const CardHeader = ({ className, ...props }: ComponentProps<'header'>) => (
	<header className={cn('mb-5 flex flex-wrap items-center gap-3', className)} {...props} />
);

export const CardTitle = ({ className, children, ...props }: ComponentProps<'h2'>) => (
	<h2
		className={cn('font-heading text-2xl font-semibold tracking-tight text-foreground', className)}
		{...props}
	>
		{children}
	</h2>
);

export const CardDescription = ({ className, ...props }: ComponentProps<'p'>) => (
	<p className={cn('text-sm leading-relaxed text-muted', className)} {...props} />
);
