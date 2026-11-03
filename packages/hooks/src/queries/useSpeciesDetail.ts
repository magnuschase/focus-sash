import type { Species } from '@focus-sash/contracts';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { dexKeys } from './queryKeys';

/** One species with its abilities; nothing is fetched without an id. */
export const useSpeciesDetail = (speciesId: string | null) =>
	useQuery({
		queryKey: dexKeys.speciesDetail(speciesId ?? ''),
		queryFn: ({ signal }) =>
			apiRequest<Species>(`/species/${encodeURIComponent(speciesId ?? '')}`, { signal }),
		enabled: Boolean(speciesId),
		staleTime: 60 * 60_000,
	});
