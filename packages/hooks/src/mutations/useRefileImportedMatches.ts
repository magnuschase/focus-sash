import type { RefileImportedMatchesResult } from '@focus-sash/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { notifyError } from '../api/notifyError';
import { pasrsKeys } from '../queries/queryKeys';

/** Moves every imported Showdown match to the team whose six matches its team preview. */
export const useRefileImportedMatches = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: () =>
			apiRequest<RefileImportedMatchesResult>('/imports/showdown/refile', { method: 'POST' }),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: pasrsKeys.all }),
		onError: notifyError,
	});
};
