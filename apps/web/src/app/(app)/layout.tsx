import type { ReactNode } from 'react';
import { AppNav } from '@/components/AppShell/AppNav';
import { ImportEvents } from '@/components/AppShell/ImportEvents';
import { KeepVisitedPages } from '@/components/AppShell/KeepVisitedPages';
import { OfflineBanner } from '@/components/AppShell/OfflineBanner';
import { TopBar } from '@/components/AppShell/TopBar';
import { PageBackground } from '@/components/Background/PageBackground';
import { OfflineQueries } from '@/components/providers/OfflineQueries';

// Signed-in pages keep the user's data for offline use; the login and public pages do not.
const AppLayout = ({ children }: { children: ReactNode }) => (
	<OfflineQueries>
		<div className='flex min-h-dvh flex-col'>
			<PageBackground variant='grid' />
			<ImportEvents />
			<KeepVisitedPages />
			<TopBar />
			<OfflineBanner />
			<main className='mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 pb-32 sm:px-8'>
				{/* Pages sit centred between the header and the dock; taller pages simply start at the top. */}
				<div className='my-auto w-full py-8'>{children}</div>
			</main>
			<AppNav />
		</div>
	</OfflineQueries>
);

export default AppLayout;
