import type { Metadata } from 'next';
import { PlannedOpponentPage } from '@/components/Planner/PlannedOpponentPage';

export const metadata: Metadata = { title: 'Add an opponent team' };

const NewPlannedOpponentPage = async ({
	params,
	searchParams,
}: {
	params: Promise<{ id: string }>;
	searchParams: Promise<{
		fromMatch?: string | string[];
		fromTournament?: string | string[];
		player?: string | string[];
	}>;
}) => {
	const [{ id }, { fromMatch, fromTournament, player }] = await Promise.all([params, searchParams]);
	return (
		<PlannedOpponentPage
			teamId={id}
			fromMatchId={typeof fromMatch === 'string' ? fromMatch : undefined}
			fromTournament={
				typeof fromTournament === 'string' && typeof player === 'string'
					? { externalId: fromTournament, player }
					: undefined
			}
		/>
	);
};

export default NewPlannedOpponentPage;
