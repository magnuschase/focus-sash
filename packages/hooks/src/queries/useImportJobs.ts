import type { ImportJobPage, PaginationQuery } from '@focus-sash/contracts';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { importKeys } from './queryKeys';

/** The user's imports, newest first. */
export const useImportJobs = (query: Partial<PaginationQuery>) =>
	useQuery({
		queryKey: importKeys.list(query),
		queryFn: ({ signal }) => apiRequest<ImportJobPage>('/imports', { query, signal }),
		placeholderData: keepPreviousData,
	});
