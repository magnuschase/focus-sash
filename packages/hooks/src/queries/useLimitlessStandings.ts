import type { LimitlessStandingPage, LimitlessStandingsQuery } from '@focus-sash/contracts';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { tournamentKeys } from './queryKeys';

/** A Limitless tournament's players with their team sheets; nothing is fetched without one. */
export const useLimitlessStandings = (
	externalId: string | null,
	query: Partial<LimitlessStandingsQuery>
) =>
	useQuery({
		queryKey: [...tournamentKeys.all, 'standings', externalId ?? '', query] as const,
		queryFn: ({ signal }) =>
			apiRequest<LimitlessStandingPage>(
				`/tournaments/limitless/${encodeURIComponent(externalId ?? '')}/standings`,
				{ query, signal }
			),
		placeholderData: keepPreviousData,
		enabled: Boolean(externalId),
		staleTime: 5 * 60_000,
	});
