import type { Team } from '@focus-sash/contracts';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { teamKeys } from './queryKeys';

export const useTeam = (teamId: string) =>
	useQuery({
		queryKey: teamKeys.detail(teamId),
		queryFn: ({ signal }) => apiRequest<Team>(`/teams/${encodeURIComponent(teamId)}`, { signal }),
	});
