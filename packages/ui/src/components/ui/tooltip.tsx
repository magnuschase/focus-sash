'use client';

import * as TooltipPrimitive from '@radix-ui/react-tooltip';
import type { ComponentProps } from 'react';
import { cn } from '../../lib/cn';

export const TooltipProvider = ({
	delayDuration = 0,
	...props
}: ComponentProps<typeof TooltipPrimitive.Provider>) => (
	<TooltipPrimitive.Provider
		data-slot='tooltip-provider'
		delayDuration={delayDuration}
		{...props}
	/>
);

export const Tooltip = (props: ComponentProps<typeof TooltipPrimitive.Root>) => (
	<TooltipProvider>
		<TooltipPrimitive.Root data-slot='tooltip' {...props} />
	</TooltipProvider>
);

export const TooltipTrigger = (props: ComponentProps<typeof TooltipPrimitive.Trigger>) => (
	<TooltipPrimitive.Trigger data-slot='tooltip-trigger' type='button' {...props} />
);

export const TooltipContent = ({
	className,
	sideOffset = 0,
	children,
	...props
}: ComponentProps<typeof TooltipPrimitive.Content>) => (
	<TooltipPrimitive.Portal>
		<TooltipPrimitive.Content
			data-slot='tooltip-content'
			sideOffset={sideOffset}
			className={cn(
				'z-50 w-fit max-w-screen origin-(--radix-tooltip-content-transform-origin) rounded-md bg-foreground px-3 py-1.5 text-center font-mono text-xs text-balance text-background sm:max-w-[480px]',
				'animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95',
				'data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2',
				className
			)}
			{...props}
		>
			{children}
			<TooltipPrimitive.Arrow className='z-50 size-2.5 translate-y-[calc(-50%_-_2px)] rotate-45 rounded-[2px] bg-foreground fill-foreground' />
		</TooltipPrimitive.Content>
	</TooltipPrimitive.Portal>
);
