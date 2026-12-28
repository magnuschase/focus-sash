import type { ArchetypePage, ArchetypesQuery } from '@focus-sash/contracts';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { archetypeKeys } from './queryKeys';

/**
 * The presets and the user's own archetypes, presets first; those that apply to a format when given.
 */
export const useArchetypes = (query: Partial<ArchetypesQuery>) =>
	useQuery({
		queryKey: archetypeKeys.list(query),
		queryFn: ({ signal }) => apiRequest<ArchetypePage>('/archetypes', { query, signal }),
		placeholderData: keepPreviousData,
	});
