import { GridBackground } from '@focus-sash/ui';
import type { ReactNode } from 'react';
import { AppNav } from '@/components/AppShell/AppNav';
import { TopBar } from '@/components/AppShell/TopBar';

const AppLayout = ({ children }: { children: ReactNode }) => (
	<div className='flex min-h-dvh flex-col'>
		<GridBackground />
		<TopBar />
		{/* Flex column so a page can centre itself vertically (my-auto) between the header and the dock. */}
		<main className='mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 pb-32 sm:px-8'>
			{children}
		</main>
		<AppNav />
	</div>
);

export default AppLayout;
