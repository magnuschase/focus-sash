import type { Metadata } from 'next';
import { ActiveTeamRedirect } from '@/components/Team/ActiveTeamRedirect';

export const metadata: Metadata = { title: 'Team' };

const ActiveTeamPage = async ({ params }: { params: Promise<{ section?: string[] }> }) => {
	const { section } = await params;
	return (
		<ActiveTeamRedirect section={section?.[0] ?? null} rest={(section ?? []).slice(1).join('/')} />
	);
};

export default ActiveTeamPage;
