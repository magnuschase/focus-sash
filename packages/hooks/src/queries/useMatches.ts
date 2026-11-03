import type { MatchesQuery, MatchPage } from '@focus-sash/contracts';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { matchKeys } from './queryKeys';

/** A team's matches from every source, newest first. */
export const useMatches = (query: Partial<MatchesQuery> & { teamId: string }) =>
	useQuery({
		queryKey: matchKeys.list(query),
		queryFn: ({ signal }) => apiRequest<MatchPage>('/matches', { query, signal }),
		placeholderData: keepPreviousData,
	});
