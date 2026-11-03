import type { Metadata } from 'next';
import { MatchesTab } from '@/components/Team/MatchesTab';

export const metadata: Metadata = { title: 'Team Matches' };

const TeamMatchesPage = async ({ params }: { params: Promise<{ id: string }> }) => {
	const { id } = await params;
	return <MatchesTab teamId={id} />;
};

export default TeamMatchesPage;
