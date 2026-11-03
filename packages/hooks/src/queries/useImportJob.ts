import type { ImportJob } from '@focus-sash/contracts';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { isImportFinished } from './isImportFinished';
import { importKeys } from './queryKeys';

/** Polling only backs up the live stream of `useImportEvents` (e.g. while it reconnects). */
const FALLBACK_POLL_MS = 10_000;

/** One import; `useImportEvents` keeps it live while it runs. */
export const useImportJob = (jobId: string | null) =>
	useQuery({
		queryKey: importKeys.detail(jobId ?? ''),
		queryFn: ({ signal }) =>
			apiRequest<ImportJob>(`/imports/${encodeURIComponent(jobId ?? '')}`, { signal }),
		enabled: Boolean(jobId),
		refetchInterval: ({ state }) =>
			state.data && !isImportFinished(state.data) ? FALLBACK_POLL_MS : false,
	});
