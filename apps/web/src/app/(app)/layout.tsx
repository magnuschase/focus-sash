import type { ReactNode } from 'react';
import { AppNav } from '@/components/AppShell/AppNav';
import { ImportEvents } from '@/components/AppShell/ImportEvents';
import { TopBar } from '@/components/AppShell/TopBar';
import { PageBackground } from '@/components/Background/PageBackground';

const AppLayout = ({ children }: { children: ReactNode }) => (
	<div className='flex min-h-dvh flex-col'>
		<PageBackground variant='grid' />
		<ImportEvents />
		<TopBar />
		<main className='mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 pb-32 sm:px-8'>
			{/* Pages sit centred between the header and the dock; taller pages simply start at the top. */}
			<div className='my-auto w-full py-8'>{children}</div>
		</main>
		<AppNav />
	</div>
);

export default AppLayout;
