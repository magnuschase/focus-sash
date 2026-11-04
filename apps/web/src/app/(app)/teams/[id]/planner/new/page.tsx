import type { Metadata } from 'next';
import { PlannedOpponentPage } from '@/components/Planner/PlannedOpponentPage';

export const metadata: Metadata = { title: 'Add an opponent team' };

const NewPlannedOpponentPage = async ({
	params,
	searchParams,
}: {
	params: Promise<{ id: string }>;
	searchParams: Promise<{ fromMatch?: string | string[] }>;
}) => {
	const [{ id }, { fromMatch }] = await Promise.all([params, searchParams]);
	return (
		<PlannedOpponentPage
			teamId={id}
			fromMatchId={typeof fromMatch === 'string' ? fromMatch : undefined}
		/>
	);
};

export default NewPlannedOpponentPage;
