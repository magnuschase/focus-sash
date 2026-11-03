import type { AnalyticsQuery, TeamUsage } from '@focus-sash/contracts';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { analyticsKeys } from './queryKeys';

/** How the team's six were brought, led and mega evolved, and its lead pairs. */
export const useTeamUsage = (query: AnalyticsQuery) =>
	useQuery({
		queryKey: analyticsKeys.section('usage', query),
		queryFn: ({ signal }) => apiRequest<TeamUsage>('/analytics/usage', { query, signal }),
	});
