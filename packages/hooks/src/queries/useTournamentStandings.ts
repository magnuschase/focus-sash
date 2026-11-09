import {
	POKEDATA_TOURNAMENT_ID,
	type LimitlessStandingPage,
	type LimitlessStandingsQuery,
} from '@focus-sash/contracts';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { tournamentKeys } from './queryKeys';

/**
 * A tournament's players with their team sheets, from the site its id belongs to (Limitless or
 * Pokedata); nothing is fetched without one.
 */
export const useTournamentStandings = (
	externalId: string | null,
	query: Partial<LimitlessStandingsQuery>
) =>
	useQuery({
		queryKey: [...tournamentKeys.all, 'standings', externalId ?? '', query] as const,
		queryFn: ({ signal }) => {
			const id = externalId ?? '';
			const site = POKEDATA_TOURNAMENT_ID.test(id) ? 'pokedata' : 'limitless';
			return apiRequest<LimitlessStandingPage>(
				`/tournaments/${site}/${encodeURIComponent(id)}/standings`,
				{ query, signal }
			);
		},
		placeholderData: keepPreviousData,
		enabled: Boolean(externalId),
		staleTime: 5 * 60_000,
	});
