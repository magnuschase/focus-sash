import type { MatchDetail, UpdateMatch } from '@focus-sash/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ApiRequestError } from '../api/ApiRequestError';
import { apiRequest } from '../api/apiRequest';
import { notifyError } from '../api/notifyError';
import { matchKeys, teamDataKeys } from '../queries/queryKeys';

export interface IUpdateMatchInput {
	matchId: string;
	edit: UpdateMatch;
}

/**
 * Saves an edit of a match made from `edit.version`. When someone saved it first (409
 * STALE_VERSION) the match is fetched again, so the editor can show what changed.
 */
export const useUpdateMatch = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ matchId, edit }: IUpdateMatchInput) =>
			apiRequest<MatchDetail>(`/matches/${encodeURIComponent(matchId)}`, {
				method: 'PATCH',
				body: edit,
			}),
		onSuccess: (match) => {
			queryClient.setQueryData(matchKeys.detail(match.id), match);
			return Promise.all(
				teamDataKeys.map((queryKey) => queryClient.invalidateQueries({ queryKey }))
			);
		},
		onError: async (error, { matchId }) => {
			notifyError(error);
			if (error instanceof ApiRequestError && error.code === 'STALE_VERSION') {
				await queryClient.invalidateQueries({ queryKey: matchKeys.detail(matchId) });
			}
		},
	});
};
