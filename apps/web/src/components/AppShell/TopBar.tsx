'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ActiveTeamSwitcher } from './ActiveTeamSwitcher';

/**
 * Header: the logo pinned to the left edge of the window and the active team pill centred on the page
 * (the 1fr / auto / 1fr grid keeps it centred whatever the logo width). On narrow screens the pill
 * moves to its own row under the logo. The account lives in the dock.
 */
export const TopBar = () => (
	<header className='grid w-full grid-cols-1 items-center gap-3 px-4 py-4 sm:px-6 md:grid-cols-[1fr_auto_1fr] md:gap-4 md:py-5'>
		<Link
			href='/'
			className='flex items-center gap-2.5 justify-self-start md:col-start-1 font-sans text-xl font-semibold tracking-tight sm:text-2xl'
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
				v1.0
			</span>
		</Link>

		<ActiveTeamSwitcher className='justify-self-center md:col-start-2' />
	</header>
);
