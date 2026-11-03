import type { MatchRevision } from '@focus-sash/contracts';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { matchKeys } from './queryKeys';

/** A match's history, newest first, each version with what it changed. */
export const useMatchRevisions = (matchId: string) =>
	useQuery({
		queryKey: matchKeys.revisions(matchId),
		queryFn: ({ signal }) =>
			apiRequest<MatchRevision[]>(`/matches/${encodeURIComponent(matchId)}/revisions`, { signal }),
	});
