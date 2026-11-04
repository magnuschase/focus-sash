import type { ImportTournament, TournamentImport } from '@focus-sash/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { notifyError } from '../api/notifyError';
import { importKeys, tournamentKeys } from '../queries/queryKeys';

/** Queues the import of the user's rounds of a Limitless tournament; the job is in the result. */
export const useImportTournament = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input: ImportTournament) =>
			apiRequest<TournamentImport>('/tournaments/import', { method: 'POST', body: input }),
		onSuccess: async ({ job }) => {
			queryClient.setQueryData(importKeys.detail(job.id), job);
			await Promise.all(
				[importKeys.lists(), tournamentKeys.all].map((queryKey) =>
					queryClient.invalidateQueries({ queryKey })
				)
			);
		},
		onError: notifyError,
	});
};
