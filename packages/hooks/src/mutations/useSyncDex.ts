import type { DexSyncResult } from '@focus-sash/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { notifyError } from '../api/notifyError';
import { dexKeys } from '../queries/queryKeys';

/** Admin only: re-imports species from Pokémon Showdown. */
export const useSyncDex = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: () => apiRequest<DexSyncResult>('/admin/dex/sync', { method: 'POST' }),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: dexKeys.all }),
		onError: notifyError,
	});
};
