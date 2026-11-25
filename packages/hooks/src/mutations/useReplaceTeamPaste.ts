import type { ReplaceTeamPaste, Team } from '@focus-sash/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { notifyError } from '../api/notifyError';

export interface IReplaceTeamPasteInput {
	teamId: string;
	paste: ReplaceTeamPaste;
}

/** Reads a team's six again from a pokepast.es link or Showdown export text. */
export const useReplaceTeamPaste = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ teamId, paste }: IReplaceTeamPasteInput) =>
			apiRequest<Team>(`/teams/${encodeURIComponent(teamId)}/paste`, {
				method: 'PUT',
				body: paste,
			}),
		// The six changes everything worked out from it: statistics, fits, exports.
		onSuccess: () => queryClient.invalidateQueries(),
		onError: notifyError,
	});
};
