import type { KeepMatches, KeepMatchesResult } from '@focus-sash/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { notifyError } from '../api/notifyError';
import { teamDataKeys } from '../queries/queryKeys';

/** Keeps matches outside their team in it, so they count for it again. */
export const useKeepMatches = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input: KeepMatches) =>
			apiRequest<KeepMatchesResult>('/matches/keep', { method: 'POST', body: input }),
		onSuccess: () =>
			Promise.all(teamDataKeys.map((queryKey) => queryClient.invalidateQueries({ queryKey }))),
		onError: notifyError,
	});
};
