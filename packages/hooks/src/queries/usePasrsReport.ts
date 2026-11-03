import type { PasrsReport } from '@focus-sash/contracts';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { pasrsKeys } from './queryKeys';

/** The PASRS report over a team's imported Showdown games; refreshed when an import finishes. */
export const usePasrsReport = (teamId: string | null) =>
	useQuery({
		queryKey: pasrsKeys.report(teamId ?? ''),
		queryFn: ({ signal }) =>
			apiRequest<PasrsReport>('/pasrs/report', { query: { teamId }, signal }),
		enabled: Boolean(teamId),
	});
