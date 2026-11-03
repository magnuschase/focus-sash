import type { Metadata } from 'next';
import { TeamMembersTab } from '@/components/Team/TeamMembersTab';

export const metadata: Metadata = { title: 'Team Members' };

const TeamMembersPage = async ({ params }: { params: Promise<{ id: string }> }) => {
	const { id } = await params;
	return <TeamMembersTab teamId={id} />;
};

export default TeamMembersPage;
