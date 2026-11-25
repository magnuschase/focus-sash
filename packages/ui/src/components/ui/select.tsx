'use client';

import * as SelectPrimitive from '@radix-ui/react-select';
import { CheckIcon, ChevronDownIcon, ChevronUpIcon } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cn } from '../../lib/cn';

// Port of shadcn/ui's select.tsx (Radix Select), using Focus Sash tokens.

export const Select = (props: ComponentProps<typeof SelectPrimitive.Root>) => (
	<SelectPrimitive.Root data-slot='select' {...props} />
);

export const SelectGroup = (props: ComponentProps<typeof SelectPrimitive.Group>) => (
	<SelectPrimitive.Group data-slot='select-group' {...props} />
);

export const SelectValue = (props: ComponentProps<typeof SelectPrimitive.Value>) => (
	<SelectPrimitive.Value data-slot='select-value' {...props} />
);

export const SelectTrigger = ({
	className,
	size = 'default',
	hideIcon = false,
	children,
	...props
}: ComponentProps<typeof SelectPrimitive.Trigger> & {
	size?: 'sm' | 'default';
	/** Leaves out the chevron, e.g. for a clear button in its place. */
	hideIcon?: boolean;
}) => (
	<SelectPrimitive.Trigger
		data-slot='select-trigger'
		data-size={size}
		className={cn(
			'flex w-fit items-center justify-between gap-2 rounded-lg border border-border bg-background px-3.5 py-2 font-mono text-sm whitespace-nowrap text-foreground shadow-xs transition-[color,box-shadow] outline-none',
			'data-[placeholder]:text-subtle data-[size=default]:h-10 data-[size=sm]:h-8',
			'hover:bg-surface-raised focus-visible:border-accent focus-visible:ring-[3px] focus-visible:ring-accent/25',
			'aria-invalid:border-danger aria-invalid:ring-danger/20 disabled:cursor-not-allowed disabled:opacity-50',
			'*:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-2',
			"[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted",
			className
		)}
		{...props}
	>
		{children}
		{!hideIcon && (
			<SelectPrimitive.Icon asChild>
				<ChevronDownIcon className='size-4 opacity-50' />
			</SelectPrimitive.Icon>
		)}
	</SelectPrimitive.Trigger>
);

export const SelectScrollUpButton = ({
	className,
	...props
}: ComponentProps<typeof SelectPrimitive.ScrollUpButton>) => (
	<SelectPrimitive.ScrollUpButton
		data-slot='select-scroll-up-button'
		className={cn('flex cursor-default items-center justify-center py-1', className)}
		{...props}
	>
		<ChevronUpIcon className='size-4' />
	</SelectPrimitive.ScrollUpButton>
);

export const SelectScrollDownButton = ({
	className,
	...props
}: ComponentProps<typeof SelectPrimitive.ScrollDownButton>) => (
	<SelectPrimitive.ScrollDownButton
		data-slot='select-scroll-down-button'
		className={cn('flex cursor-default items-center justify-center py-1', className)}
		{...props}
	>
		<ChevronDownIcon className='size-4' />
	</SelectPrimitive.ScrollDownButton>
);

export const SelectContent = ({
	className,
	children,
	position = 'popper',
	align = 'center',
	...props
}: ComponentProps<typeof SelectPrimitive.Content>) => (
	<SelectPrimitive.Portal>
		<SelectPrimitive.Content
			data-slot='select-content'
			className={cn(
				'relative z-50 max-h-(--radix-select-content-available-height) min-w-[8rem] origin-(--radix-select-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-lg border border-border bg-surface-raised font-mono text-foreground shadow-md',
				'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95',
				'data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2',
				position === 'popper' &&
					'data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1',
				className
			)}
			position={position}
			align={align}
			{...props}
		>
			<SelectScrollUpButton />
			<SelectPrimitive.Viewport
				className={cn(
					'p-1',
					position === 'popper' &&
						'h-[var(--radix-select-trigger-height)] w-full min-w-[var(--radix-select-trigger-width)] scroll-my-1'
				)}
			>
				{children}
			</SelectPrimitive.Viewport>
			<SelectScrollDownButton />
		</SelectPrimitive.Content>
	</SelectPrimitive.Portal>
);

export const SelectLabel = ({
	className,
	...props
}: ComponentProps<typeof SelectPrimitive.Label>) => (
	<SelectPrimitive.Label
		data-slot='select-label'
		className={cn('px-2 py-1.5 text-xs tracking-wider text-muted uppercase', className)}
		{...props}
	/>
);

export const SelectItem = ({
	className,
	children,
	...props
}: ComponentProps<typeof SelectPrimitive.Item>) => (
	<SelectPrimitive.Item
		data-slot='select-item'
		className={cn(
			'relative flex w-full cursor-default items-center gap-2 rounded-md py-1.5 pr-8 pl-2 text-sm outline-hidden select-none',
			'focus:bg-accent-muted focus:text-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
			"[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted",
			'*:[span]:last:flex *:[span]:last:items-center *:[span]:last:gap-2',
			className
		)}
		{...props}
	>
		<span className='absolute right-2 flex size-3.5 items-center justify-center'>
			<SelectPrimitive.ItemIndicator>
				<CheckIcon className='size-4 text-accent-soft' />
			</SelectPrimitive.ItemIndicator>
		</span>
		<SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
	</SelectPrimitive.Item>
);

export const SelectSeparator = ({
	className,
	...props
}: ComponentProps<typeof SelectPrimitive.Separator>) => (
	<SelectPrimitive.Separator
		data-slot='select-separator'
		className={cn('pointer-events-none -mx-1 my-1 h-px bg-border', className)}
		{...props}
	/>
);
