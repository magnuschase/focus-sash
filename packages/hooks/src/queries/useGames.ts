import type { GamesQuery, PlayedGamePage } from '@focus-sash/contracts';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { gameKeys } from './queryKeys';

/** A team's games from every source, newest first. */
export const useGames = (query: Partial<GamesQuery> & { teamId: string }) =>
	useQuery({
		queryKey: gameKeys.list(query),
		queryFn: ({ signal }) => apiRequest<PlayedGamePage>('/games', { query, signal }),
		placeholderData: keepPreviousData,
	});
