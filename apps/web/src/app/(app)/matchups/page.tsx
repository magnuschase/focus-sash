import type { Metadata } from 'next';
import { ComingSoon } from '@/components/ComingSoon/ComingSoon';

export const metadata: Metadata = { title: 'Matchup Analyzer' };

const MatchupAnalyzerPage = () => (
	<ComingSoon
		title='Matchup Analyzer'
		stage={4}
		description='Lead and bring statistics grouped by opposing archetype tags, plus a plan per matchup.'
	/>
);

export default MatchupAnalyzerPage;
