import type { CreatePlayerAlias, PlayerAlias } from '@focus-sash/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { notifyError } from '../api/notifyError';
import { aliasKeys } from '../queries/queryKeys';

export const useCreateAlias = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input: CreatePlayerAlias) =>
			apiRequest<PlayerAlias>('/me/aliases', { method: 'POST', body: input }),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: aliasKeys.all }),
		onError: notifyError,
	});
};
