import type { SortMatchesResult } from '@focus-sash/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { notifyError } from '../api/notifyError';
import { teamDataKeys } from '../queries/queryKeys';

/** Merges split Bo3 sets and moves every imported match to the team whose six it shows. */
export const useSortMatches = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: () => apiRequest<SortMatchesResult>('/matches/sort', { method: 'POST' }),
		onSuccess: () =>
			Promise.all(teamDataKeys.map((queryKey) => queryClient.invalidateQueries({ queryKey }))),
		onError: notifyError,
	});
};
