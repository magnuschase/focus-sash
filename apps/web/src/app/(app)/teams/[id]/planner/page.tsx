import type { Metadata } from 'next';
import { PlannerTab } from '@/components/Team/PlannerTab';

export const metadata: Metadata = { title: 'Matchup Planner' };

const TeamPlannerPage = async ({ params }: { params: Promise<{ id: string }> }) => {
	const { id } = await params;
	return <PlannerTab teamId={id} />;
};

export default TeamPlannerPage;
