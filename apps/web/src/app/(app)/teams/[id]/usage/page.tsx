import type { Metadata } from 'next';
import { UsageTab } from '@/components/Team/UsageTab';

export const metadata: Metadata = { title: 'Team Usage' };

const TeamUsagePage = async ({ params }: { params: Promise<{ id: string }> }) => {
	const { id } = await params;
	return <UsageTab teamId={id} />;
};

export default TeamUsagePage;
