import type { ItemPage, ItemsQuery } from '@focus-sash/contracts';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { dexKeys } from './queryKeys';

/** Held items by name, e.g. to autocomplete one; `megaStone: true` for the mega stones. */
export const useItems = (query: Partial<ItemsQuery>) =>
	useQuery({
		queryKey: dexKeys.items(query),
		queryFn: ({ signal }) => apiRequest<ItemPage>('/items', { query, signal }),
		placeholderData: keepPreviousData,
		staleTime: 10 * 60_000,
	});
