'use client';

import { useMe } from '@focus-sash/hooks';
import { UserRound } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { ActiveTeamSwitcher } from './ActiveTeamSwitcher';

/**
 * Header from the mock-up: logo, the active team as sprites with a switcher, and the user button.
 * A 1fr / auto / 1fr grid keeps the team pill centred on the page whatever the side widths are.
 */
export const TopBar = () => {
	const { data: me } = useMe();

	return (
		<header className='mx-auto grid w-full max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 py-5 sm:px-8'>
			<Link
				href='/'
				className='col-start-1 flex items-center gap-2.5 justify-self-start font-sans text-xl font-semibold tracking-tight sm:text-2xl'
			>
				<Image
					src='/focus-sash-sprite-sv.png'
					alt=''
					width={36}
					height={36}
					priority
					className='size-8 sm:size-9'
				/>
				FOCUS_SASH
				<span className='rounded bg-surface-raised px-1.5 py-0.5 font-mono text-xs text-muted'>
					v0.1
				</span>
			</Link>

			<ActiveTeamSwitcher className='col-start-2' />

			<Link
				href='/user'
				aria-label={me ? `Account of ${me.name}` : 'Account'}
				// Explicit column: on small screens the team pill is hidden and must not shift this over.
				className='col-start-3 flex size-11 items-center justify-center justify-self-end rounded-full bg-accent-soft text-background transition-transform hover:scale-105'
			>
				<UserRound className='size-5' />
			</Link>
		</header>
	);
};
