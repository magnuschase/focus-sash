import type { Metadata } from 'next';
import { Suspense } from 'react';
import { TeamSheetPage } from '@/components/TeamSheet/TeamSheetPage';

export const metadata: Metadata = { title: 'Team Sheet' };

// The team starts from the link's search params, which are only known in the browser.
const TeamSheetRoute = () => (
	<Suspense>
		<TeamSheetPage />
	</Suspense>
);

export default TeamSheetRoute;
