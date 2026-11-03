'use client';

import { Command as CommandPrimitive } from 'cmdk';
import { SearchIcon } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cn } from '../../lib/cn';

// Port of shadcn/ui's command.tsx (cmdk), using Focus Sash tokens.

export const Command = ({ className, ...props }: ComponentProps<typeof CommandPrimitive>) => (
	<CommandPrimitive
		data-slot='command'
		className={cn(
			'flex h-full w-full flex-col overflow-hidden rounded-lg bg-surface-raised font-mono text-foreground',
			className
		)}
		{...props}
	/>
);

export const CommandInput = ({
	className,
	...props
}: ComponentProps<typeof CommandPrimitive.Input>) => (
	<div
		data-slot='command-input-wrapper'
		className='flex h-10 items-center gap-2 border-b border-border px-3'
	>
		<SearchIcon aria-hidden className='size-4 shrink-0 text-muted' />
		<CommandPrimitive.Input
			data-slot='command-input'
			className={cn(
				'flex h-10 w-full bg-transparent py-3 text-sm outline-hidden placeholder:text-subtle disabled:cursor-not-allowed disabled:opacity-50',
				className
			)}
			{...props}
		/>
	</div>
);

export const CommandList = ({
	className,
	...props
}: ComponentProps<typeof CommandPrimitive.List>) => (
	<CommandPrimitive.List
		data-slot='command-list'
		className={cn('max-h-72 scroll-py-1 overflow-x-hidden overflow-y-auto', className)}
		{...props}
	/>
);

export const CommandEmpty = (props: ComponentProps<typeof CommandPrimitive.Empty>) => (
	<CommandPrimitive.Empty
		data-slot='command-empty'
		className='py-6 text-center text-sm text-muted'
		{...props}
	/>
);

export const CommandGroup = ({
	className,
	...props
}: ComponentProps<typeof CommandPrimitive.Group>) => (
	<CommandPrimitive.Group
		data-slot='command-group'
		className={cn(
			'overflow-hidden p-1 text-foreground **:[[cmdk-group-heading]]:px-2 **:[[cmdk-group-heading]]:py-1.5 **:[[cmdk-group-heading]]:text-xs **:[[cmdk-group-heading]]:tracking-[0.14em] **:[[cmdk-group-heading]]:text-muted **:[[cmdk-group-heading]]:uppercase',
			className
		)}
		{...props}
	/>
);

export const CommandItem = ({
	className,
	...props
}: ComponentProps<typeof CommandPrimitive.Item>) => (
	<CommandPrimitive.Item
		data-slot='command-item'
		className={cn(
			'relative flex cursor-default items-center gap-2 rounded-md px-2 py-1.5 text-sm outline-hidden select-none',
			'data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50 data-[selected=true]:bg-border',
			"[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
			className
		)}
		{...props}
	/>
);
