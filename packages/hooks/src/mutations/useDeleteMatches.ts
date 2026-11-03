import type { DeleteMatches, DeleteMatchesResult } from '@focus-sash/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { notifyError } from '../api/notifyError';
import { teamDataKeys } from '../queries/queryKeys';

/** Deletes matches with their games, e.g. the games of a wrong import. */
export const useDeleteMatches = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input: DeleteMatches) =>
			apiRequest<DeleteMatchesResult>('/matches/delete', { method: 'POST', body: input }),
		onSuccess: () =>
			Promise.all(teamDataKeys.map((queryKey) => queryClient.invalidateQueries({ queryKey }))),
		onError: notifyError,
	});
};
