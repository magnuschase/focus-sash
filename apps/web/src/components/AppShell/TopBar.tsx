'use client';

import { useMe } from '@focus-sash/hooks';
import { MonoLabel } from '@focus-sash/ui';
import { ArrowLeftRight, UserRound } from 'lucide-react';
import Link from 'next/link';

/** Header from the mock-up: logo, the active team as sprites (from stage 1) and the user button. */
export const TopBar = () => {
	const { data: me } = useMe();

	return (
		<header className='mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 py-5 sm:px-8'>
			<Link href='/' className='font-sans text-xl font-semibold tracking-tight sm:text-2xl'>
				FOCUS_SASH
				<span className='ml-2 rounded bg-surface-raised px-1.5 py-0.5 align-middle font-mono text-xs text-muted'>
					v0.1
				</span>
			</Link>

			<div className='hidden items-center gap-4 rounded-2xl border border-border/70 bg-surface px-5 py-2.5 md:flex'>
				<MonoLabel className='flex items-center gap-2'>
					<span aria-hidden className='size-1.5 rounded-full bg-accent-soft' />
					Selected team:
				</MonoLabel>
				<span className='text-sm text-subtle'>no team yet</span>
				<ArrowLeftRight aria-hidden className='size-4 text-subtle' />
			</div>

			<Link
				href='/user'
				aria-label={me ? `Account of ${me.name}` : 'Account'}
				className='flex size-11 items-center justify-center rounded-full bg-accent-soft text-background transition-transform hover:scale-105'
			>
				<UserRound className='size-5' />
			</Link>
		</header>
	);
};
