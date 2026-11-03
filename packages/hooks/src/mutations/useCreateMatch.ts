import type { CreateMatch, Match } from '@focus-sash/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { notifyError } from '../api/notifyError';
import { teamDataKeys } from '../queries/queryKeys';

/** Notes a match by hand; the team's lists and statistics pick it up. */
export const useCreateMatch = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input: CreateMatch) =>
			apiRequest<Match>('/matches', { method: 'POST', body: input }),
		onSuccess: () =>
			Promise.all(teamDataKeys.map((queryKey) => queryClient.invalidateQueries({ queryKey }))),
		onError: notifyError,
	});
};
