import type { Format } from '@focus-sash/contracts';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { dexKeys } from './queryKeys';

export const useFormats = () =>
	useQuery({
		queryKey: dexKeys.formats(),
		queryFn: ({ signal }) => apiRequest<Format[]>('/formats', { signal }),
		// Formats change only with a release.
		staleTime: 60 * 60_000,
	});
