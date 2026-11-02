import type { TeamPage, TeamsQuery } from '@focus-sash/contracts';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { teamKeys } from './queryKeys';

export const useTeams = (query: Partial<TeamsQuery>) =>
	useQuery({
		queryKey: teamKeys.list(query),
		queryFn: ({ signal }) => apiRequest<TeamPage>('/teams', { query, signal }),
		placeholderData: keepPreviousData,
	});
