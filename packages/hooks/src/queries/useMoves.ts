import type { MovePage, MovesQuery } from '@focus-sash/contracts';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { dexKeys } from './queryKeys';

/** Moves by name, e.g. to autocomplete one. */
export const useMoves = (query: Partial<MovesQuery>) =>
	useQuery({
		queryKey: dexKeys.moves(query),
		queryFn: ({ signal }) => apiRequest<MovePage>('/moves', { query, signal }),
		placeholderData: keepPreviousData,
		staleTime: 10 * 60_000,
	});
