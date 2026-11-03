import type { MatchesQuery, MatchPage } from '@focus-sash/contracts';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { matchKeys } from './queryKeys';

/** The matches of a team (of every team without `teamId`) from every source, newest first. */
export const useMatches = (query: Partial<MatchesQuery>) =>
	useQuery({
		queryKey: matchKeys.list(query),
		queryFn: ({ signal }) => apiRequest<MatchPage>('/matches', { query, signal }),
		placeholderData: keepPreviousData,
	});
