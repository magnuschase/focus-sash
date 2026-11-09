'use client';

import { ActiveTeamSwitcher } from './ActiveTeamSwitcher';
import { Logo } from './Logo';

/**
 * Header: the logo pinned to the left edge of the window and the active team pill centred on the page
 * (the 1fr / auto / 1fr grid keeps it centred whatever the logo width). On narrow screens the pill
 * moves to its own row under the logo. The account lives in the dock.
 */
export const TopBar = () => (
	<header className='grid w-full grid-cols-1 items-center gap-3 px-4 py-4 sm:px-6 md:grid-cols-[1fr_auto_1fr] md:gap-4 md:py-5'>
		<Logo className='justify-self-start md:col-start-1' />

		<ActiveTeamSwitcher className='justify-self-center md:col-start-2' />
	</header>
);
