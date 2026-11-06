import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { ApiRequestError } from '../api/ApiRequestError';
import { notifyError } from '../api/notifyError';
import { importKeys, teamDataKeys, teamKeys } from '../queries/queryKeys';

/**
 * Deletes a team; one with matches only `withMatches` (they go with it). Without it, such a team
 * answers TEAM_HAS_MATCHES, left to the caller to ask about rather than shown as an error.
 */
export const useDeleteTeam = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ teamId, withMatches = false }: { teamId: string; withMatches?: boolean }) =>
			apiRequest<void>(`/teams/${encodeURIComponent(teamId)}`, {
				method: 'DELETE',
				query: { withMatches },
			}),
		onSuccess: () =>
			Promise.all(
				[teamKeys.all, importKeys.lists(), ...teamDataKeys].map((queryKey) =>
					queryClient.invalidateQueries({ queryKey })
				)
			),
		onError: (error) => {
			if (!(error instanceof ApiRequestError && error.code === 'TEAM_HAS_MATCHES')) {
				notifyError(error);
			}
		},
	});
};
