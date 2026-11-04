import type { Metadata } from 'next';
import { PlannedOpponentPage } from '@/components/Planner/PlannedOpponentPage';

export const metadata: Metadata = { title: 'Edit opponent team' };

const EditPlannedOpponentPage = async ({
	params,
}: {
	params: Promise<{ id: string; plannedId: string }>;
}) => {
	const { id, plannedId } = await params;
	return <PlannedOpponentPage teamId={id} plannedOpponentId={plannedId} />;
};

export default EditPlannedOpponentPage;
