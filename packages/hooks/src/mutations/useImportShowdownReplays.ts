import type { ImportJob, ImportShowdownReplays } from '@focus-sash/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { notifyError } from '../api/notifyError';
import { importKeys } from '../queries/queryKeys';

/** Queues an import of replay links; the returned job is tracked with `useImportJob`. */
export const useImportShowdownReplays = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input: ImportShowdownReplays) =>
			apiRequest<ImportJob>('/imports/showdown/replays', { method: 'POST', body: input }),
		onSuccess: async (job) => {
			queryClient.setQueryData(importKeys.detail(job.id), job);
			await queryClient.invalidateQueries({ queryKey: importKeys.lists() });
		},
		onError: notifyError,
	});
};
