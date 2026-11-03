import type { MoveMatches, MoveMatchesResult } from '@focus-sash/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { notifyError } from '../api/notifyError';
import { teamDataKeys } from '../queries/queryKeys';

/** Moves matches to another of the user's teams in the same format. */
export const useMoveMatches = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input: MoveMatches) =>
			apiRequest<MoveMatchesResult>('/matches/move', { method: 'POST', body: input }),
		onSuccess: () =>
			Promise.all(teamDataKeys.map((queryKey) => queryClient.invalidateQueries({ queryKey }))),
		onError: notifyError,
	});
};
