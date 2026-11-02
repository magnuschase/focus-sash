import type { TeamPage, TeamsQuery } from '@focus-sash/contracts';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { teamKeys } from './queryKeys';

const FIRST_TEAM: Partial<TeamsQuery> = { page: 1, pageSize: 1 };

/** The user's active team (the API lists it first) as `data`, or null when no team is active. */
export const useActiveTeam = () =>
	useQuery({
		queryKey: teamKeys.list(FIRST_TEAM),
		queryFn: ({ signal }) => apiRequest<TeamPage>('/teams', { query: FIRST_TEAM, signal }),
		select: (page) => {
			const first = page.items[0];
			return first?.isActive ? first : null;
		},
	});
