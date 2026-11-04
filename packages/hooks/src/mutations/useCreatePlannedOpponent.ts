import type { CreatePlannedOpponent, PlannedOpponent } from '@focus-sash/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { notifyError } from '../api/notifyError';
import { plannerKeys } from '../queries/queryKeys';

/** Adds an opposing team to a team's planner, after the others. */
export const useCreatePlannedOpponent = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input: CreatePlannedOpponent) =>
			apiRequest<PlannedOpponent>('/planned-opponents', { method: 'POST', body: input }),
		onSuccess: (planned) => {
			queryClient.setQueryData(plannerKeys.detail(planned.id), planned);
			return queryClient.invalidateQueries({ queryKey: plannerKeys.lists() });
		},
		onError: notifyError,
	});
};
