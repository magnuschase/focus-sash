import type { Team } from '@focus-sash/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { notifyError } from '../api/notifyError';
import { teamKeys } from '../queries/queryKeys';

export type TeamAction = 'activate' | 'archive' | 'restore';

export interface ITeamActionInput {
	teamId: string;
	action: TeamAction;
}

/** POST /teams/:id/activate | archive | restore */
export const useTeamAction = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ teamId, action }: ITeamActionInput) =>
			apiRequest<Team>(`/teams/${encodeURIComponent(teamId)}/${action}`, { method: 'POST' }),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: teamKeys.all }),
		onError: notifyError,
	});
};
