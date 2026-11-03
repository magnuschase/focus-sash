import type { Metadata } from 'next';
import { MovesTab } from '@/components/Team/MovesTab';

export const metadata: Metadata = { title: 'Team Moves' };

const TeamMovesPage = async ({ params }: { params: Promise<{ id: string }> }) => {
	const { id } = await params;
	return <MovesTab teamId={id} />;
};

export default TeamMovesPage;
