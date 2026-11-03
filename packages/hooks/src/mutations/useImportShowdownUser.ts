import type { ImportJob, ImportShowdownUser } from '@focus-sash/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { notifyError } from '../api/notifyError';
import { importKeys } from '../queries/queryKeys';

/** Queues an import of every public replay of a Showdown name in a format. */
export const useImportShowdownUser = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input: ImportShowdownUser) =>
			apiRequest<ImportJob>('/imports/showdown/user', { method: 'POST', body: input }),
		onSuccess: async (job) => {
			queryClient.setQueryData(importKeys.detail(job.id), job);
			await queryClient.invalidateQueries({ queryKey: importKeys.lists() });
		},
		onError: notifyError,
	});
};
