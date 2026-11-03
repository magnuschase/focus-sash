import type { AnalyticsQuery, TeamMatchups } from '@focus-sash/contracts';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { analyticsKeys } from './queryKeys';

/** The team's win rate and attendance against every Pokémon its opponents had. */
export const useTeamMatchups = (query: AnalyticsQuery) =>
	useQuery({
		queryKey: analyticsKeys.section('matchups', query),
		queryFn: ({ signal }) => apiRequest<TeamMatchups>('/analytics/matchups', { query, signal }),
	});
