'use client';

import { useMe } from '@focus-sash/hooks';
import { UserRound } from 'lucide-react';
import Link from 'next/link';
import { ActiveTeamSwitcher } from './ActiveTeamSwitcher';

/** Header from the mock-up: logo, the active team as sprites with a switcher, and the user button. */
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

			<ActiveTeamSwitcher />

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
