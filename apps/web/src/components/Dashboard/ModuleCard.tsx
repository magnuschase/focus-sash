import { MonoLabel } from '@focus-sash/ui';
import { ArrowRight, type LucideIcon } from 'lucide-react';
import Link from 'next/link';

export interface IModuleCardProps {
	href: string;
	icon: LucideIcon;
	label: string;
	title: string;
	description: string;
	meta: string[];
}

/** One of the three module tiles at the top of the dashboard (Matchups, Usage, Match Archive). */
export const ModuleCard = ({
	href,
	icon: Icon,
	label,
	title,
	description,
	meta,
}: IModuleCardProps) => (
	<Link
		href={href}
		className='group flex flex-col gap-3 rounded-xl border border-border/70 bg-background/60 p-6 transition-colors hover:border-accent/60 select-none'
	>
		<span className='flex items-center justify-between'>
			<MonoLabel className='flex items-center gap-2 text-accent-soft'>
				<Icon aria-hidden className='size-4' />
				{label}
			</MonoLabel>
			<ArrowRight
				aria-hidden
				className='size-4 text-muted transition-transform group-hover:translate-x-0.5'
			/>
		</span>
		<span className='font-heading text-2xl font-semibold tracking-tight'>{title}</span>
		<span className='text-sm leading-relaxed text-muted'>{description}</span>
		<span className='mt-auto text-xs text-accent-soft'>{meta.join(' • ')}</span>
	</Link>
);
