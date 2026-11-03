import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { notifyError } from '../api/notifyError';
import { teamDataKeys } from '../queries/queryKeys';

/** Deletes one match with its games. */
export const useDeleteMatch = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (matchId: string) =>
			apiRequest<void>(`/matches/${encodeURIComponent(matchId)}`, { method: 'DELETE' }),
		onSuccess: () =>
			Promise.all(teamDataKeys.map((queryKey) => queryClient.invalidateQueries({ queryKey }))),
		onError: notifyError,
	});
};
