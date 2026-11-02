import type { Metadata } from 'next';
import { TeamDetail } from '@/components/Teams/TeamDetail';

export const metadata: Metadata = { title: 'Team' };

const TeamPage = async ({ params }: { params: Promise<{ id: string }> }) => {
	const { id } = await params;
	return <TeamDetail teamId={id} />;
};

export default TeamPage;
