import type { ImportPlannedOpponents, PlannedOpponentsImport } from '@focus-sash/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { notifyError } from '../api/notifyError';
import { plannerKeys } from '../queries/queryKeys';

/** Adds an opposing team to a team's planner for each pokepast.es link, after the others. */
export const useImportPlannedOpponents = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input: ImportPlannedOpponents) =>
			apiRequest<PlannedOpponentsImport>('/planned-opponents/imports', {
				method: 'POST',
				body: input,
			}),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: plannerKeys.lists() }),
		onError: notifyError,
	});
};
