import type { Metadata } from 'next';
import { ComingSoon } from '@/components/ComingSoon/ComingSoon';

export const metadata: Metadata = { title: 'Tournaments' };

const TournamentsPage = () => (
	<ComingSoon
		title='Tournaments'
		stage={5}
		description='Search Limitless VGC tournaments, import your rounds with open team sheets and follow live events.'
	/>
);

export default TournamentsPage;
