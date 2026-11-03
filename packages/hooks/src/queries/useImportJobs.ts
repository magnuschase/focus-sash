import type { ImportJobPage, ImportJobsQuery } from '@focus-sash/contracts';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { importKeys } from './queryKeys';

/** The user's imports, newest first, optionally only some statuses (e.g. the queue). */
export const useImportJobs = (query: Partial<ImportJobsQuery>) =>
	useQuery({
		queryKey: importKeys.list(query),
		queryFn: ({ signal }) => apiRequest<ImportJobPage>('/imports', { query, signal }),
		placeholderData: keepPreviousData,
	});
