import type { PlannedOpponent, UpdatePlannedOpponent } from '@focus-sash/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ApiRequestError } from '../api/ApiRequestError';
import { apiRequest } from '../api/apiRequest';
import { notifyError } from '../api/notifyError';
import { plannerKeys } from '../queries/queryKeys';

export interface IUpdatePlannedOpponentInput {
	plannedOpponentId: string;
	edit: UpdatePlannedOpponent;
}

/**
 * Saves an edit of a planned opponent made from `edit.version`. When someone saved it first (409
 * STALE_VERSION) it is fetched again, so the editor can say so.
 */
export const useUpdatePlannedOpponent = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ plannedOpponentId, edit }: IUpdatePlannedOpponentInput) =>
			apiRequest<PlannedOpponent>(`/planned-opponents/${encodeURIComponent(plannedOpponentId)}`, {
				method: 'PATCH',
				body: edit,
			}),
		onSuccess: (planned) => {
			queryClient.setQueryData(plannerKeys.detail(planned.id), planned);
			return queryClient.invalidateQueries({ queryKey: plannerKeys.lists() });
		},
		onError: async (error, { plannedOpponentId }) => {
			notifyError(error);
			if (error instanceof ApiRequestError && error.code === 'STALE_VERSION') {
				await queryClient.invalidateQueries({ queryKey: plannerKeys.detail(plannedOpponentId) });
			}
		},
	});
};
