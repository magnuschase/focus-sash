import type { Metadata } from 'next';
import { PlannerTab } from '@/components/Team/PlannerTab';

export const metadata: Metadata = { title: 'Matchup Planner' };

const TeamPlannerPage = () => <PlannerTab />;

export default TeamPlannerPage;
