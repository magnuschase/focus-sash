import type { SpeciesPage, SpeciesQuery } from '@focus-sash/contracts';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { dexKeys } from './queryKeys';

export const useSpecies = (query: Partial<SpeciesQuery>) =>
	useQuery({
		queryKey: dexKeys.species(query),
		queryFn: ({ signal }) => apiRequest<SpeciesPage>('/species', { query, signal }),
		placeholderData: keepPreviousData,
		staleTime: 10 * 60_000,
	});
