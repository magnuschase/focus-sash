import type { PlannedOpponent } from '@focus-sash/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { notifyError } from '../api/notifyError';
import { archetypeKeys, plannerKeys } from '../queries/queryKeys';

/**
 * Tags a planned opponent by hand with these archetypes and new tags by name (`names`), and no
 * others.
 */
export const useSetPlannedArchetypes = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({
			plannedOpponentId,
			archetypeIds,
			names = [],
		}: {
			plannedOpponentId: string;
			archetypeIds: string[];
			names?: string[];
		}) =>
			apiRequest<PlannedOpponent>(
				`/planned-opponents/${encodeURIComponent(plannedOpponentId)}/archetypes`,
				{ method: 'PUT', body: { archetypeIds, names } }
			),
		onSuccess: (planned) => {
			queryClient.setQueryData(plannerKeys.detail(planned.id), planned);
			return Promise.all(
				[plannerKeys.lists(), archetypeKeys.all].map((queryKey) =>
					queryClient.invalidateQueries({ queryKey })
				)
			);
		},
		onError: notifyError,
	});
};
