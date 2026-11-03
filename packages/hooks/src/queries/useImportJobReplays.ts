import type { ImportJobReplayPage, ImportJobReplaysQuery } from '@focus-sash/contracts';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { importKeys } from './queryKeys';

/** The replays of an import in order, e.g. `{ status: 'FAILED' }` for the ones that failed and why. */
export const useImportJobReplays = (
	jobId: string,
	query: Partial<ImportJobReplaysQuery>,
	{ enabled = true }: { enabled?: boolean } = {}
) =>
	useQuery({
		enabled,
		queryKey: importKeys.replays(jobId, query),
		queryFn: ({ signal }) =>
			apiRequest<ImportJobReplayPage>(`/imports/${encodeURIComponent(jobId)}/replays`, {
				query,
				signal,
			}),
		placeholderData: keepPreviousData,
	});
