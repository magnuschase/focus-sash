import type { Team, UpdateTeam } from '@focus-sash/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { notifyError } from '../api/notifyError';
import { teamKeys } from '../queries/queryKeys';

export interface IUpdateTeamInput {
	teamId: string;
	patch: UpdateTeam;
}

export const useUpdateTeam = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ teamId, patch }: IUpdateTeamInput) =>
			apiRequest<Team>(`/teams/${encodeURIComponent(teamId)}`, { method: 'PATCH', body: patch }),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: teamKeys.all }),
		onError: notifyError,
	});
};
