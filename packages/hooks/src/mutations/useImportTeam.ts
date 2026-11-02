import type { ImportTeam, Team } from '@focus-sash/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { notifyError } from '../api/notifyError';
import { teamKeys } from '../queries/queryKeys';

export const useImportTeam = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input: ImportTeam) => apiRequest<Team>('/teams', { method: 'POST', body: input }),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: teamKeys.all }),
		onError: notifyError,
	});
};
