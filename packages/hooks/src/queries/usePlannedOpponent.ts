import type { PlannedOpponent } from '@focus-sash/contracts';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { plannerKeys } from './queryKeys';

/** One planned opponent, e.g. to edit it; nothing is fetched without an id. */
export const usePlannedOpponent = (plannedOpponentId: string | null) =>
	useQuery({
		queryKey: plannerKeys.detail(plannedOpponentId ?? ''),
		queryFn: ({ signal }) =>
			apiRequest<PlannedOpponent>(
				`/planned-opponents/${encodeURIComponent(plannedOpponentId ?? '')}`,
				{ signal }
			),
		enabled: Boolean(plannedOpponentId),
	});
