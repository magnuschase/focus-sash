import type { ComponentProps } from 'react';
import { cn } from '../../lib/cn';

export const Input = ({ className, ...props }: ComponentProps<'input'>) => (
	<input
		className={cn(
			'h-11 w-full rounded-lg border border-border bg-background px-4 font-mono text-sm text-foreground placeholder:text-subtle',
			'transition-colors focus:border-accent focus:outline-none aria-invalid:border-danger',
			className
		)}
		{...props}
	/>
);

export const FieldError = ({ className, ...props }: ComponentProps<'p'>) => (
	<p role='alert' className={cn('mt-1.5 text-xs text-danger', className)} {...props} />
);
