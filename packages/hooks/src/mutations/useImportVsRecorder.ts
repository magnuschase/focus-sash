import type { ImportVsRecorder, VsRecorderImport } from '@focus-sash/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { notifyError } from '../api/notifyError';
import { aliasKeys, archetypeKeys, importKeys, teamDataKeys, teamKeys } from '../queries/queryKeys';

/**
 * Imports a VS Recorder team by share code or export; its replays come as a replay import (the job
 * in the result).
 */
export const useImportVsRecorder = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input: ImportVsRecorder) =>
			apiRequest<VsRecorderImport>('/vs-recorder/imports', { method: 'POST', body: input }),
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
