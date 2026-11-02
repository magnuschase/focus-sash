import { Card, MonoLabel } from '@focus-sash/ui';
import { ArrowRight, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';

export interface IFeaturePanelProps {
	icon: LucideIcon;
	label: string;
	badge: string;
	title: string;
	description: string;
	href: string;
	cta: string;
	children?: ReactNode;
}

/** Lower dashboard panels (Showdown, Notes): headline, preview area and a call to action. */
export const FeaturePanel = ({
	icon: Icon,
	label,
	badge,
	title,
	description,
	href,
	cta,
	children,
}: IFeaturePanelProps) => (
	<Card className='flex flex-col gap-6 select-none'>
		<header className='flex items-center justify-between gap-3'>
			<span className='flex items-center gap-3 font-sans text-2xl font-semibold'>
				<Icon aria-hidden className='size-5' />
				{label}
			</span>
			<MonoLabel className='rounded-md bg-surface-raised px-2.5 py-1 text-accent-soft'>
				{badge}
			</MonoLabel>
		</header>
		<div className='flex flex-col gap-3'>
			<h3 className='font-heading text-2xl font-semibold tracking-tight'>{title}</h3>
			<p className='text-sm leading-relaxed text-muted'>{description}</p>
		</div>
		{children}
		<Link
			href={href}
			className='mt-auto flex items-center justify-between rounded-lg bg-surface-raised px-5 py-3.5 text-sm transition-colors hover:bg-border'
		>
			{cta}
			<ArrowRight aria-hidden className='size-4' />
		</Link>
	</Card>
);
