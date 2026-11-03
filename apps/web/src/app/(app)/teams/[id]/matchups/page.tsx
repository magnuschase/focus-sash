import type { Metadata } from 'next';
import { MatchupsTab } from '@/components/Team/MatchupsTab';

export const metadata: Metadata = { title: 'Team Matchups' };

const TeamMatchupsPage = async ({ params }: { params: Promise<{ id: string }> }) => {
	const { id } = await params;
	return <MatchupsTab teamId={id} />;
};

export default TeamMatchupsPage;
