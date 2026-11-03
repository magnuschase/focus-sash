import type { Metadata } from 'next';
import { GamesTab } from '@/components/Team/GamesTab';

export const metadata: Metadata = { title: 'Team Games' };

const TeamGamesPage = async ({ params }: { params: Promise<{ id: string }> }) => {
	const { id } = await params;
	return <GamesTab teamId={id} />;
};

export default TeamGamesPage;
