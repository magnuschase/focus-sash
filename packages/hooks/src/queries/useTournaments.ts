import type { TournamentPage, TournamentsQuery } from '@focus-sash/contracts';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { tournamentKeys } from './queryKeys';

/** How often the list is read again while a tournament is followed: its rounds come in live. */
const LIVE_REFRESH_MS = 60_000;

/** The user's imported tournaments, latest first. */
export const useTournaments = (query: Partial<TournamentsQuery>) =>
	useQuery({
		queryKey: tournamentKeys.list(query),
		queryFn: ({ signal }) => apiRequest<TournamentPage>('/tournaments', { query, signal }),
		placeholderData: keepPreviousData,
		refetchInterval: (state) =>
			state.state.data?.items.some((item) => item.entry.followed && !item.finished)
				? LIVE_REFRESH_MS
				: false,
	});
