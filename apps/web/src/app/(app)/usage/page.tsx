import type { Metadata } from 'next';
import { ComingSoon } from '@/components/ComingSoon/ComingSoon';

export const metadata: Metadata = { title: 'Usage Analytics' };

const UsageAnalyticsPage = () => (
	<ComingSoon
		title='Usage Analytics'
		stage={4}
		description='Your Pokémon, lead combos and win rates across Showdown, Champions notes and tournaments.'
	/>
);

export default UsageAnalyticsPage;
