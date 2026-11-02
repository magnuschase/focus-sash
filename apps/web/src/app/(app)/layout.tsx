import { GridBackground } from '@focus-sash/ui';
import type { ReactNode } from 'react';
import { AppNav } from '@/components/AppShell/AppNav';
import { TopBar } from '@/components/AppShell/TopBar';

const AppLayout = ({ children }: { children: ReactNode }) => (
	<div className='flex min-h-dvh flex-col'>
		<GridBackground />
		<TopBar />
		<main className='mx-auto w-full max-w-7xl flex-1 px-4 pb-32 sm:px-8'>{children}</main>
		<AppNav />
	</div>
);

export default AppLayout;
