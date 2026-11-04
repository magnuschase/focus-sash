import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { notifyError } from '../api/notifyError';
import { plannerKeys } from '../queries/queryKeys';

/** Deletes a planned opponent with its plans. */
export const useDeletePlannedOpponent = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (plannedOpponentId: string) =>
			apiRequest<void>(`/planned-opponents/${encodeURIComponent(plannedOpponentId)}`, {
				method: 'DELETE',
			}),
		onSuccess: (_, plannedOpponentId) => {
			queryClient.removeQueries({ queryKey: plannerKeys.detail(plannedOpponentId) });
			return queryClient.invalidateQueries({ queryKey: plannerKeys.lists() });
		},
		onError: notifyError,
	});
};
