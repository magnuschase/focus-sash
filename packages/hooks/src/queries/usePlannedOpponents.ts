import type { PlannedOpponentPage, PlannedOpponentsQuery } from '@focus-sash/contracts';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { plannerKeys } from './queryKeys';

/** A team's planned opponents in the planner's order, of those with `species` when given. */
export const usePlannedOpponents = (query: Partial<PlannedOpponentsQuery>) =>
	useQuery({
		queryKey: plannerKeys.list(query),
		queryFn: ({ signal }) =>
			apiRequest<PlannedOpponentPage>('/planned-opponents', { query, signal }),
		placeholderData: keepPreviousData,
		enabled: Boolean(query.teamId),
	});
