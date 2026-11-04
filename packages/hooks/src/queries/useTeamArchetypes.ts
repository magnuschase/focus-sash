import type { AnalyticsQuery, TeamArchetypes } from '@focus-sash/contracts';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { analyticsKeys } from './queryKeys';

/** The team's record, leads and brings against each archetype its opponents were tagged with. */
export const useTeamArchetypes = (query: AnalyticsQuery) =>
	useQuery({
		queryKey: analyticsKeys.section('archetypes', query),
		queryFn: ({ signal }) => apiRequest<TeamArchetypes>('/analytics/archetypes', { query, signal }),
	});
