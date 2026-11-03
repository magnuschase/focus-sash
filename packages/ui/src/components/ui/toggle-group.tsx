'use client';

import * as ToggleGroupPrimitive from '@radix-ui/react-toggle-group';
import type { VariantProps } from 'class-variance-authority';
import { createContext, useContext, useMemo, type ComponentProps, type CSSProperties } from 'react';
import { cn } from '../../lib/cn';
import { toggleVariants } from './toggle';

// Port of shadcn/ui's toggle-group.tsx (Radix Toggle Group), using Focus Sash tokens.

type ToggleGroupStyle = VariantProps<typeof toggleVariants> & {
	/** Space between the items in Tailwind steps; 0 joins them into one segmented control. */
	spacing?: number;
};

const ToggleGroupContext = createContext<ToggleGroupStyle>({
	variant: 'default',
	size: 'default',
	spacing: 0,
});

export const ToggleGroup = ({
	className,
	variant,
	size,
	spacing = 0,
	children,
	...props
}: ComponentProps<typeof ToggleGroupPrimitive.Root> & ToggleGroupStyle) => {
	const style = useMemo(() => ({ variant, size, spacing }), [variant, size, spacing]);
	return (
		<ToggleGroupPrimitive.Root
			data-slot='toggle-group'
			data-variant={variant}
			data-size={size}
			data-spacing={spacing}
			style={{ '--gap': spacing } as CSSProperties}
			className={cn(
				'group/toggle-group flex w-fit flex-wrap items-center gap-[--spacing(var(--gap))] rounded-lg',
				className
			)}
			{...props}
		>
			<ToggleGroupContext.Provider value={style}>{children}</ToggleGroupContext.Provider>
		</ToggleGroupPrimitive.Root>
	);
};

export const ToggleGroupItem = ({
	className,
	variant,
	size,
	...props
}: ComponentProps<typeof ToggleGroupPrimitive.Item> & VariantProps<typeof toggleVariants>) => {
	const context = useContext(ToggleGroupContext);
	return (
		<ToggleGroupPrimitive.Item
			data-slot='toggle-group-item'
			data-variant={context.variant ?? variant}
			data-size={context.size ?? size}
			data-spacing={context.spacing}
			className={cn(
				toggleVariants({ variant: context.variant ?? variant, size: context.size ?? size }),
				'w-auto min-w-0 shrink-0 focus:z-10 focus-visible:z-10',
				'data-[spacing=0]:rounded-none data-[spacing=0]:first:rounded-l-lg data-[spacing=0]:last:rounded-r-lg',
				'data-[spacing=0]:data-[variant=outline]:border-l-0 data-[spacing=0]:data-[variant=outline]:first:border-l',
				className
			)}
			{...props}
		/>
	);
};
