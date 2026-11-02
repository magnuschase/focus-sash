import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { notifyError } from '../api/notifyError';
import { teamKeys } from '../queries/queryKeys';

export const useDeleteTeam = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (teamId: string) =>
			apiRequest<void>(`/teams/${encodeURIComponent(teamId)}`, { method: 'DELETE' }),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: teamKeys.all }),
		onError: notifyError,
	});
};
