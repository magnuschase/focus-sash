import type { Metadata } from 'next';
import { Suspense } from 'react';
import { UnsortedMatches } from '@/components/Showdown/UnsortedMatches';

export const metadata: Metadata = { title: 'Matches outside their team' };

// The filters start from the link's search params, which are only known in the browser.
const UnsortedMatchesPage = () => (
	<Suspense>
		<UnsortedMatches />
	</Suspense>
);

export default UnsortedMatchesPage;
