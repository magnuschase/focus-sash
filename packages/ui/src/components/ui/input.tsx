import type { ComponentProps } from 'react';
import { cn } from '../../lib/cn';

export const inputClassName = cn(
	'h-10 w-full min-w-0 rounded-lg border border-border bg-background px-3.5 py-1 font-mono text-sm text-foreground shadow-xs transition-[color,box-shadow] outline-none',
	'placeholder:text-subtle selection:bg-accent selection:text-white',
	'file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground',
	'disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50',
	'focus-visible:border-accent focus-visible:ring-[3px] focus-visible:ring-accent/25',
	'aria-invalid:border-danger aria-invalid:ring-danger/20'
);

export const Input = ({ className, type, ...props }: ComponentProps<'input'>) => (
	<input type={type} data-slot='input' className={cn(inputClassName, className)} {...props} />
);
