'use client';

import * as SwitchPrimitive from '@radix-ui/react-switch';
import type { ComponentProps } from 'react';
import { cn } from '../../lib/cn';

// Port of shadcn/ui's switch.tsx (Radix Switch), using Focus Sash tokens.

export const Switch = ({
	className,
	size = 'default',
	...props
}: ComponentProps<typeof SwitchPrimitive.Root> & { size?: 'sm' | 'default' }) => (
	<SwitchPrimitive.Root
		data-slot='switch'
		data-size={size}
		className={cn(
			'peer inline-flex shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent shadow-xs transition-colors outline-none',
			'data-[state=checked]:bg-accent data-[state=unchecked]:bg-border-strong',
			'focus-visible:ring-[3px] focus-visible:ring-accent/25 disabled:cursor-not-allowed disabled:opacity-50',
			'aria-invalid:ring-[3px] aria-invalid:ring-danger/20',
			'data-[size=default]:h-6 data-[size=default]:w-10 data-[size=sm]:h-4 data-[size=sm]:w-7',
			className
		)}
		{...props}
	>
		<SwitchPrimitive.Thumb
			data-slot='switch-thumb'
			className={cn(
				'pointer-events-none block rounded-full bg-foreground shadow-lg ring-0 transition-transform',
				'data-[state=unchecked]:translate-x-0',
				size === 'sm'
					? 'size-3 data-[state=checked]:translate-x-3'
					: 'size-5 data-[state=checked]:translate-x-4'
			)}
		/>
	</SwitchPrimitive.Root>
);
