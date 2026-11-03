import type { AnalyticsQuery, TeamOverview } from '@focus-sash/contracts';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { analyticsKeys } from './queryKeys';

/** The team's record over games and matches from every source (header of the team workspace). */
export const useTeamOverview = (query: AnalyticsQuery) =>
	useQuery({
		queryKey: analyticsKeys.section('overview', query),
		queryFn: ({ signal }) => apiRequest<TeamOverview>('/analytics/overview', { query, signal }),
	});
