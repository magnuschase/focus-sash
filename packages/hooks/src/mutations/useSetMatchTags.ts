import type { MatchTag } from '@focus-sash/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { notifyError } from '../api/notifyError';
import { archetypeKeys, teamDataKeys } from '../queries/queryKeys';

export interface ISetMatchTagsInput {
	matchId: string;
	archetypeIds: string[];
}

/** Tags a match by hand with these archetypes and no others. */
export const useSetMatchTags = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ matchId, archetypeIds }: ISetMatchTagsInput) =>
			apiRequest<MatchTag[]>(`/matches/${encodeURIComponent(matchId)}/archetypes`, {
				method: 'PUT',
				body: { archetypeIds },
			}),
		onSuccess: () =>
			Promise.all(
				[archetypeKeys.all, ...teamDataKeys].map((queryKey) =>
					queryClient.invalidateQueries({ queryKey })
				)
			),
		onError: notifyError,
	});
};
