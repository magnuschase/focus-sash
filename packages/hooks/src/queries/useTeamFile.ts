import type { TeamFile } from '@focus-sash/contracts';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { teamFileKeys } from './queryKeys';

/**
 * One of the user's teams as a file of the app's own format, read while `enabled` (e.g. while the
 * export dialog is open) and not kept afterwards.
 */
export const useTeamFile = (teamId: string, enabled: boolean) =>
	useQuery({
		queryKey: teamFileKeys.export(teamId),
		queryFn: ({ signal }) => apiRequest<TeamFile>(`/team-files/${teamId}`, { signal }),
		enabled,
		staleTime: 0,
		gcTime: 0,
	});
