'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ActiveTeamSwitcher } from './ActiveTeamSwitcher';

/**
 * Header: the logo pinned to the left edge of the window and the active team pill centred on the page
 * (the 1fr / auto / 1fr grid keeps it centred whatever the logo width). The account lives in the dock.
 */
export const TopBar = () => (
	<header className='grid w-full grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 py-5 sm:px-6'>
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
	</header>
);
