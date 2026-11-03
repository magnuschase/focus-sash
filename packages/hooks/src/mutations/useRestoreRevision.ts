import type { MatchDetail } from '@focus-sash/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ApiRequestError } from '../api/ApiRequestError';
import { apiRequest } from '../api/apiRequest';
import { notifyError } from '../api/notifyError';
import { matchKeys, teamDataKeys } from '../queries/queryKeys';

export interface IRestoreRevisionInput {
	matchId: string;
	revision: number;
	/** The match's current version. */
	version: number;
}

/** Brings back an older version of a match as a new revision. */
export const useRestoreRevision = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ matchId, revision, version }: IRestoreRevisionInput) =>
			apiRequest<MatchDetail>(
				`/matches/${encodeURIComponent(matchId)}/revisions/${revision}/restore`,
				{ method: 'POST', body: { version } }
			),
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
