import type { ImportTeamFile, TeamFileImport } from '@focus-sash/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { notifyError } from '../api/notifyError';
import { aliasKeys, archetypeKeys, importKeys, teamDataKeys, teamKeys } from '../queries/queryKeys';

/**
 * Imports a team file into a new team or one of the user's; its matches played on Showdown come as
 * a replay import (the job in the result).
 */
export const useImportTeamFile = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input: ImportTeamFile) =>
			apiRequest<TeamFileImport>('/team-files', { method: 'POST', body: input }),
		onSuccess: async ({ job }) => {
			if (job) {
				queryClient.setQueryData(importKeys.detail(job.id), job);
			}
			await Promise.all(
				[teamKeys.all, aliasKeys.all, archetypeKeys.all, importKeys.lists(), ...teamDataKeys].map(
					(queryKey) => queryClient.invalidateQueries({ queryKey })
				)
			);
		},
		onError: notifyError,
	});
};
