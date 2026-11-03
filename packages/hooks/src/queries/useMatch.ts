import type { MatchDetail } from '@focus-sash/contracts';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { matchKeys } from './queryKeys';

/** One match with all of its notes, e.g. to edit it; nothing is fetched without an id. */
export const useMatch = (matchId: string | null) =>
	useQuery({
		queryKey: matchKeys.detail(matchId ?? ''),
		queryFn: ({ signal }) =>
			apiRequest<MatchDetail>(`/matches/${encodeURIComponent(matchId ?? '')}`, { signal }),
		enabled: Boolean(matchId),
	});
