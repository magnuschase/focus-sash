import type { ComponentType, ReactNode } from 'react';
import { cn } from '../../lib/cn';

export interface IFloatingNavItem {
	href: string;
	label: string;
	active?: boolean;
}

export interface IFloatingNavLinkProps {
	href: string;
	className?: string;
	children: ReactNode;
	'aria-current'?: 'page';
}

export interface IFloatingNavProps {
	items: IFloatingNavItem[];
	/** Router-aware link component (e.g. Next.js `Link`); keeps this package framework-agnostic. */
	linkComponent: ComponentType<IFloatingNavLinkProps>;
	className?: string;
}

/** Bottom floating navigation bar from the dashboard mock-up. */
export const FloatingNav = ({ items, linkComponent: Link, className }: IFloatingNavProps) => (
	<nav
		aria-label='Main'
		className={cn(
			'fixed inset-x-0 bottom-4 z-40 mx-auto flex w-fit max-w-[calc(100%-2rem)] items-center gap-1 overflow-x-auto rounded-2xl border border-border/70 bg-surface/90 p-1.5 backdrop-blur',
			className
		)}
	>
		{items.map((item) => (
			<Link
				key={item.href}
				href={item.href}
				aria-current={item.active ? 'page' : undefined}
				className={cn(
					'rounded-xl px-4 py-2 font-mono text-sm whitespace-nowrap text-muted transition-colors hover:text-foreground',
					item.active && 'bg-accent text-white shadow-glow hover:text-white'
				)}
			>
				{item.label}
			</Link>
		))}
	</nav>
);
