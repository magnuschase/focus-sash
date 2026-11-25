import type { Team, UpdateTeamMember } from '@focus-sash/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { notifyError } from '../api/notifyError';
import { teamFileKeys, teamKeys } from '../queries/queryKeys';

export interface IUpdateTeamMemberInput {
	teamId: string;
	/** 1–6, in paste order. */
	slot: number;
	patch: UpdateTeamMember;
}

/** Changes the stat alignment or Stat Points of one Pokémon of a team, and its paste with it. */
export const useUpdateTeamMember = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ teamId, slot, patch }: IUpdateTeamMemberInput) =>
			apiRequest<Team>(`/teams/${encodeURIComponent(teamId)}/members/${slot}`, {
				method: 'PATCH',
				body: patch,
			}),
		onSuccess: () =>
			Promise.all([
				queryClient.invalidateQueries({ queryKey: teamKeys.all }),
				// An export carries the paste.
				queryClient.invalidateQueries({ queryKey: teamFileKeys.all }),
			]),
		onError: notifyError,
	});
};
