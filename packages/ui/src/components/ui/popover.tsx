'use client';

import * as PopoverPrimitive from '@radix-ui/react-popover';
import type { ComponentProps } from 'react';
import { cn } from '../../lib/cn';

// Port of shadcn/ui's popover.tsx (Radix Popover), using Focus Sash tokens.

export const Popover = (props: ComponentProps<typeof PopoverPrimitive.Root>) => (
	<PopoverPrimitive.Root data-slot='popover' {...props} />
);

export const PopoverTrigger = (props: ComponentProps<typeof PopoverPrimitive.Trigger>) => (
	<PopoverPrimitive.Trigger data-slot='popover-trigger' {...props} />
);

export const PopoverAnchor = (props: ComponentProps<typeof PopoverPrimitive.Anchor>) => (
	<PopoverPrimitive.Anchor data-slot='popover-anchor' {...props} />
);

export const PopoverContent = ({
	className,
	align = 'center',
	sideOffset = 4,
	...props
}: ComponentProps<typeof PopoverPrimitive.Content>) => (
	<PopoverPrimitive.Portal>
		<PopoverPrimitive.Content
			data-slot='popover-content'
			align={align}
			sideOffset={sideOffset}
			className={cn(
				'z-50 w-72 origin-(--radix-popover-content-transform-origin) rounded-lg border border-border bg-surface-raised p-4 text-foreground shadow-md outline-hidden',
				'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95',
				className
			)}
			{...props}
		/>
	</PopoverPrimitive.Portal>
);
