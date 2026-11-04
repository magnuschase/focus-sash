import type { ArchetypeMatrix } from '@focus-sash/contracts';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { analyticsKeys } from './queryKeys';

/** Every team of the user's in the format against every archetype it met. */
export const useArchetypeMatrix = (formatId: string | undefined) =>
	useQuery({
		queryKey: analyticsKeys.archetypeMatrix(formatId ?? ''),
		queryFn: ({ signal }) =>
			apiRequest<ArchetypeMatrix>('/analytics/archetype-matrix', {
				query: { formatId },
				signal,
			}),
		enabled: Boolean(formatId),
	});
