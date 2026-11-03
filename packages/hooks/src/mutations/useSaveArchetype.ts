import type { Archetype, SaveArchetype } from '@focus-sash/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { notifyError } from '../api/notifyError';
import { archetypeKeys, teamDataKeys } from '../queries/queryKeys';

export interface ISaveArchetypeInput {
	/** None for a new archetype. */
	archetypeId?: string;
	archetype: SaveArchetype;
}

/** Adds or replaces an archetype; the matches it tags change with it. */
export const useSaveArchetype = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ archetypeId, archetype }: ISaveArchetypeInput) =>
			archetypeId
				? apiRequest<Archetype>(`/archetypes/${encodeURIComponent(archetypeId)}`, {
						method: 'PUT',
						body: archetype,
					})
				: apiRequest<Archetype>('/archetypes', { method: 'POST', body: archetype }),
		onSuccess: () =>
			Promise.all(
				[archetypeKeys.all, ...teamDataKeys].map((queryKey) =>
					queryClient.invalidateQueries({ queryKey })
				)
			),
		onError: notifyError,
	});
};
