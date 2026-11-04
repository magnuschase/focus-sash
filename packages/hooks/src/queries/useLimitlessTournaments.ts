import type { LimitlessTournamentPage, LimitlessTournamentsQuery } from '@focus-sash/contracts';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { tournamentKeys } from './queryKeys';

/** Recent Limitless tournaments of a format; nothing is fetched without one. */
export const useLimitlessTournaments = (query: Partial<LimitlessTournamentsQuery>) =>
	useQuery({
		queryKey: tournamentKeys.limitless(query),
		queryFn: ({ signal }) =>
			apiRequest<LimitlessTournamentPage>('/tournaments/limitless', { query, signal }),
		placeholderData: keepPreviousData,
		enabled: Boolean(query.formatId),
		// Limitless's list changes as tournaments are scheduled, not by the second.
		staleTime: 5 * 60_000,
	});
