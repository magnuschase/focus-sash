import type { PokedataTournamentPage, PokedataTournamentsQuery } from '@focus-sash/contracts';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { tournamentKeys } from './queryKeys';

/** Pokedata's tournaments, newest first; with `q`, those named like it. */
export const usePokedataTournaments = (
	query: Partial<PokedataTournamentsQuery>,
	{ enabled = true }: { enabled?: boolean } = {}
) =>
	useQuery({
		queryKey: tournamentKeys.pokedata(query),
		queryFn: ({ signal }) =>
			apiRequest<PokedataTournamentPage>('/tournaments/pokedata', { query, signal }),
		placeholderData: keepPreviousData,
		enabled,
		// A new official tournament is listed every week or so.
		staleTime: 5 * 60_000,
	});
