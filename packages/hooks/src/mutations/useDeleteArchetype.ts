import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { notifyError } from '../api/notifyError';
import { archetypeKeys, teamDataKeys } from '../queries/queryKeys';

/** Deletes an archetype with its tags. */
export const useDeleteArchetype = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (archetypeId: string) =>
			apiRequest<void>(`/archetypes/${encodeURIComponent(archetypeId)}`, { method: 'DELETE' }),
		onSuccess: () =>
			Promise.all(
				[archetypeKeys.all, ...teamDataKeys].map((queryKey) =>
					queryClient.invalidateQueries({ queryKey })
				)
			),
		onError: notifyError,
	});
};
