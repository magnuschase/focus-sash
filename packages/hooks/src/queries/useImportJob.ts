import type { ImportJob } from '@focus-sash/contracts';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { API_BASE_PATH, apiRequest } from '../api/apiRequest';
import { isImportFinished } from './isImportFinished';
import { importKeys } from './queryKeys';

/** Polling only backs up the live stream (e.g. while it reconnects). */
const FALLBACK_POLL_MS = 5_000;

/**
 * One import, kept live while it runs: progress arrives as server-sent events and is written into
 * the query cache. Its replay lists refresh when another replay fails, and the import list when it
 * finishes.
 */
export const useImportJob = (jobId: string | null) => {
	const queryClient = useQueryClient();
	const query = useQuery({
		queryKey: importKeys.detail(jobId ?? ''),
		queryFn: ({ signal }) =>
			apiRequest<ImportJob>(`/imports/${encodeURIComponent(jobId ?? '')}`, { signal }),
		enabled: Boolean(jobId),
		refetchInterval: ({ state }) =>
			state.data && !isImportFinished(state.data) ? FALLBACK_POLL_MS : false,
	});
	const running = query.data ? !isImportFinished(query.data) : false;

	useEffect(() => {
		if (!jobId || !running) {
			return undefined;
		}
		const source = new EventSource(`${API_BASE_PATH}/imports/${encodeURIComponent(jobId)}/events`);
		source.addEventListener('progress', (event) => {
			const job = JSON.parse((event as MessageEvent<string>).data) as ImportJob;
			const previous = queryClient.getQueryData<ImportJob>(importKeys.detail(jobId));
			queryClient.setQueryData(importKeys.detail(jobId), job);
			if (job.failed !== previous?.failed) {
				queryClient
					.invalidateQueries({ queryKey: importKeys.replayLists(jobId) })
					.catch(() => undefined);
			}
			if (isImportFinished(job)) {
				// The server ends the stream; without close() EventSource would reconnect.
				source.close();
				queryClient.invalidateQueries({ queryKey: importKeys.lists() }).catch(() => undefined);
			}
		});
		return () => source.close();
	}, [jobId, running, queryClient]);

	return query;
};
