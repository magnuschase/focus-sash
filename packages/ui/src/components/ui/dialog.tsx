'use client';

import * as DialogPrimitive from '@radix-ui/react-dialog';
import { XIcon } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cn } from '../../lib/cn';

// Port of shadcn/ui's dialog.tsx (Radix Dialog), using Focus Sash tokens.

export const Dialog = (props: ComponentProps<typeof DialogPrimitive.Root>) => (
	<DialogPrimitive.Root data-slot='dialog' {...props} />
);

export const DialogTrigger = (props: ComponentProps<typeof DialogPrimitive.Trigger>) => (
	<DialogPrimitive.Trigger data-slot='dialog-trigger' {...props} />
);

export const DialogClose = (props: ComponentProps<typeof DialogPrimitive.Close>) => (
	<DialogPrimitive.Close data-slot='dialog-close' {...props} />
);

export const DialogContent = ({
	className,
	children,
	...props
}: ComponentProps<typeof DialogPrimitive.Content>) => (
	<DialogPrimitive.Portal>
		<DialogPrimitive.Overlay
			data-slot='dialog-overlay'
			className='fixed inset-0 z-50 bg-black/60 backdrop-blur-sm data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0'
		/>
		<DialogPrimitive.Content
			data-slot='dialog-content'
			className={cn(
				'fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 flex-col gap-5 overflow-y-auto rounded-card border border-border/70 bg-surface p-6 shadow-lg outline-none sm:p-8',
				'data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95',
				className
			)}
			{...props}
		>
			{children}
			<DialogPrimitive.Close className='absolute top-4 right-4 rounded-md p-1 text-muted transition-colors outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-accent/25'>
				<XIcon aria-hidden className='size-4' />
				<span className='sr-only'>Close</span>
			</DialogPrimitive.Close>
		</DialogPrimitive.Content>
	</DialogPrimitive.Portal>
);

export const DialogHeader = ({ className, ...props }: ComponentProps<'div'>) => (
	<div data-slot='dialog-header' className={cn('flex flex-col gap-1 pr-6', className)} {...props} />
);

export const DialogFooter = ({ className, ...props }: ComponentProps<'div'>) => (
	<div
		data-slot='dialog-footer'
		className={cn('flex flex-wrap items-center justify-end gap-2', className)}
		{...props}
	/>
);

export const DialogTitle = ({
	className,
	...props
}: ComponentProps<typeof DialogPrimitive.Title>) => (
	<DialogPrimitive.Title
		data-slot='dialog-title'
		className={cn('font-heading text-2xl font-semibold tracking-tight text-foreground', className)}
		{...props}
	/>
);

export const DialogDescription = ({
	className,
	...props
}: ComponentProps<typeof DialogPrimitive.Description>) => (
	<DialogPrimitive.Description
		data-slot='dialog-description'
		className={cn('text-sm leading-relaxed text-muted', className)}
		{...props}
	/>
);
