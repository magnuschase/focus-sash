import type { AnalyticsQuery, TeamMoves } from '@focus-sash/contracts';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { analyticsKeys } from './queryKeys';

/** Moves the team's six used, from replay logs. */
export const useTeamMoves = (query: AnalyticsQuery) =>
	useQuery({
		queryKey: analyticsKeys.section('moves', query),
		queryFn: ({ signal }) => apiRequest<TeamMoves>('/analytics/moves', { query, signal }),
	});
