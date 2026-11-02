import type { ComponentProps } from 'react';
import { cn } from '../../lib/cn';

export const Textarea = ({ className, ...props }: ComponentProps<'textarea'>) => (
	<textarea
		data-slot='textarea'
		className={cn(
			'min-h-20 w-full min-w-0 rounded-lg border border-border bg-background px-3.5 py-2.5 font-mono text-sm text-foreground shadow-xs transition-[color,box-shadow] outline-none',
			'placeholder:text-subtle selection:bg-accent selection:text-white',
			'disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50',
			'focus-visible:border-accent focus-visible:ring-[3px] focus-visible:ring-accent/25',
			'aria-invalid:border-danger aria-invalid:ring-danger/20',
			className
		)}
		{...props}
	/>
);
