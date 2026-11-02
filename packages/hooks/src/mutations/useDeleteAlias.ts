import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { notifyError } from '../api/notifyError';
import { aliasKeys } from '../queries/queryKeys';

export const useDeleteAlias = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (aliasId: string) =>
			apiRequest<void>(`/me/aliases/${encodeURIComponent(aliasId)}`, { method: 'DELETE' }),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: aliasKeys.all }),
		onError: notifyError,
	});
};
