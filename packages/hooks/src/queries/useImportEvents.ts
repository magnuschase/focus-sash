import type { ImportJob, ImportJobPage } from '@focus-sash/contracts';
import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { API_BASE_PATH } from '../api/apiRequest';
import { isImportFinished } from './isImportFinished';
import { importKeys, teamDataKeys } from './queryKeys';

/** The import as the cache last saw it: its detail query, or any import list showing it. */
const findCachedJob = (queryClient: QueryClient, jobId: string) =>
	queryClient.getQueryData<ImportJob>(importKeys.detail(jobId)) ??
	queryClient
		.getQueriesData<ImportJobPage>({ queryKey: importKeys.lists() })
		.flatMap(([, page]) => page?.items ?? [])
		.find((job) => job.id === jobId);

const refresh = (queryClient: QueryClient, queryKey: readonly unknown[]) => {
	queryClient.invalidateQueries({ queryKey }).catch(() => undefined);
};

/**
 * Keeps all of the user's imports live while mounted, over one server-sent event stream: every
 * `progress` event updates the import's detail and the lists that show it. Lists refetch when an
 * import changes status (it moves between the queue and the history), team games and statistics
 * when one finishes (it filed new games), an import's failed replays when another one fails, and
 * everything when the stream (re)connects, to catch up on missed events.
 */
export const useImportEvents = (enabled = true) => {
	const queryClient = useQueryClient();

	useEffect(() => {
		if (!enabled) {
			return undefined;
		}
		const source = new EventSource(`${API_BASE_PATH}/imports/events`);
		source.addEventListener('open', () => refresh(queryClient, importKeys.all));
		source.addEventListener('progress', (event) => {
			const job = JSON.parse((event as MessageEvent<string>).data) as ImportJob;
			const previous = findCachedJob(queryClient, job.id);
			queryClient.setQueryData(importKeys.detail(job.id), job);
			queryClient.setQueriesData<ImportJobPage>({ queryKey: importKeys.lists() }, (page) =>
				page
					? { ...page, items: page.items.map((item) => (item.id === job.id ? job : item)) }
					: page
			);
			if (previous?.status !== job.status) {
				refresh(queryClient, importKeys.lists());
				if (isImportFinished(job)) {
					teamDataKeys.forEach((queryKey) => refresh(queryClient, queryKey));
				}
			}
			if (previous?.failed !== job.failed) {
				refresh(queryClient, importKeys.replayLists(job.id));
			}
		});
		return () => source.close();
	}, [enabled, queryClient]);
};
