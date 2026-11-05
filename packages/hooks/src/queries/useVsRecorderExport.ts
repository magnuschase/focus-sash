import type { VsRecorderExport } from '@focus-sash/contracts';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { vsRecorderKeys } from './queryKeys';

/**
 * One of the user's teams in VS Recorder's export format, read while `enabled` (e.g. while the
 * export dialog is open) and not kept afterwards: it holds every replay's battle log.
 */
export const useVsRecorderExport = (teamId: string, enabled: boolean) =>
	useQuery({
		queryKey: vsRecorderKeys.export(teamId),
		queryFn: ({ signal }) =>
			apiRequest<VsRecorderExport>(`/vs-recorder/exports/${teamId}`, { signal }),
		enabled,
		staleTime: 0,
		gcTime: 0,
	});
