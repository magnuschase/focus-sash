'use client';

import * as TogglePrimitive from '@radix-ui/react-toggle';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentProps } from 'react';
import { cn } from '../../lib/cn';

// Port of shadcn/ui's toggle.tsx (Radix Toggle), using Focus Sash tokens.

export const toggleVariants = cva(
	[
		'inline-flex items-center justify-center gap-2 rounded-lg font-mono text-sm whitespace-nowrap text-muted transition-[color,box-shadow] outline-none',
		'hover:bg-surface-raised hover:text-foreground disabled:pointer-events-none disabled:opacity-50',
		'focus-visible:ring-[3px] focus-visible:ring-accent/25 aria-invalid:border-danger',
		'data-[state=on]:bg-accent-muted data-[state=on]:text-accent-soft',
		"[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
	],
	{
		variants: {
			variant: {
				default: 'bg-transparent',
				outline: 'border border-border bg-background shadow-xs',
			},
			size: {
				default: 'h-10 min-w-10 px-3',
				sm: 'h-8 min-w-8 px-2 text-xs',
				lg: 'h-12 min-w-12 px-4',
			},
		},
		defaultVariants: { variant: 'default', size: 'default' },
	}
);

export const Toggle = ({
	className,
	variant,
	size,
	...props
}: ComponentProps<typeof TogglePrimitive.Root> & VariantProps<typeof toggleVariants>) => (
	<TogglePrimitive.Root
		data-slot='toggle'
		className={cn(toggleVariants({ variant, size }), className)}
		{...props}
	/>
);
