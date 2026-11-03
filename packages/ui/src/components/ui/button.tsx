import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentProps } from 'react';
import { cn } from '../../lib/cn';

export const buttonVariants = cva(
	'inline-flex shrink-0 items-center justify-center gap-2 rounded-lg font-mono text-sm whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4',
	{
		variants: {
			variant: {
				primary: 'bg-accent text-white hover:bg-accent-strong shadow-glow',
				secondary: 'bg-surface-raised text-foreground hover:bg-border',
				/** Bordered like an input, e.g. next to form fields. */
				outline:
					'border border-border bg-background text-foreground shadow-xs hover:bg-surface-raised',
				ghost: 'text-muted hover:bg-surface-raised hover:text-foreground',
				link: 'text-link hover:underline underline-offset-4',
				danger: 'bg-danger/15 text-danger hover:bg-danger/25',
			},
			size: {
				sm: 'h-8 px-3 text-xs',
				md: 'h-10 px-4',
				lg: 'h-12 px-5',
				icon: 'size-10',
			},
		},
		defaultVariants: {
			variant: 'secondary',
			size: 'md',
		},
	}
);

export type ButtonProps = ComponentProps<'button'> &
	VariantProps<typeof buttonVariants> & {
		/** Render the child element (e.g. a Next.js Link) with button styles. */
		asChild?: boolean;
	};

export const Button = ({ className, variant, size, asChild = false, ...props }: ButtonProps) => {
	const Component = asChild ? Slot : 'button';
	return <Component className={cn(buttonVariants({ variant, size }), className)} {...props} />;
};
