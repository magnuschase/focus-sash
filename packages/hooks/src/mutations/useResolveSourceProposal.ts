import type { MatchDetail, ResolveSourceProposal } from '@focus-sash/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { notifyError } from '../api/notifyError';
import { matchKeys, teamDataKeys } from '../queries/queryKeys';

/** Takes what Limitless says now of a round the user changed, or keeps the user's version. */
export const useResolveSourceProposal = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ matchId, ...input }: ResolveSourceProposal & { matchId: string }) =>
			apiRequest<MatchDetail>(`/matches/${encodeURIComponent(matchId)}/source-proposal`, {
				method: 'POST',
				body: input,
			}),
		onSuccess: (match) => {
			queryClient.setQueryData(matchKeys.detail(match.id), match);
			return Promise.all(
				teamDataKeys.map((queryKey) => queryClient.invalidateQueries({ queryKey }))
			);
		},
		onError: notifyError,
	});
};
