import type { TournamentImport } from '@focus-sash/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { notifyError } from '../api/notifyError';
import { importKeys, tournamentKeys } from '../queries/queryKeys';

export interface ITournamentActionInput {
	tournamentId: string;
	/** `sync` imports new rounds now; `follow` and `unfollow` turn the live sync on or off. */
	action: 'sync' | 'follow' | 'unfollow';
}

/** Syncs a tournament now, or follows or stops following it. */
export const useTournamentAction = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ tournamentId, action }: ITournamentActionInput) =>
			apiRequest<TournamentImport | undefined>(
				`/tournaments/${encodeURIComponent(tournamentId)}/${action === 'sync' ? 'sync' : 'follow'}`,
				{ method: action === 'unfollow' ? 'DELETE' : 'POST' }
			),
		onSuccess: async (result) => {
			if (result) {
				queryClient.setQueryData(importKeys.detail(result.job.id), result.job);
			}
			await Promise.all(
				[importKeys.lists(), tournamentKeys.all].map((queryKey) =>
					queryClient.invalidateQueries({ queryKey })
				)
			);
		},
		onError: notifyError,
	});
};
