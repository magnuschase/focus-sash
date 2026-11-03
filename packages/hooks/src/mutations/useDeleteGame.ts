import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { notifyError } from '../api/notifyError';
import { teamDataKeys } from '../queries/queryKeys';

/** Deletes one game of a match; the last game of a match deletes the match too. */
export const useDeleteGame = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (gameId: string) =>
			apiRequest<void>(`/games/${encodeURIComponent(gameId)}`, { method: 'DELETE' }),
		onSuccess: () =>
			Promise.all(teamDataKeys.map((queryKey) => queryClient.invalidateQueries({ queryKey }))),
		onError: notifyError,
	});
};
