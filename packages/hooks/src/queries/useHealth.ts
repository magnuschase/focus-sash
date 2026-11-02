import type { Health } from '@focus-sash/contracts';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { healthKeys } from './queryKeys';

export const useHealth = () =>
	useQuery({
		queryKey: healthKeys.all,
		queryFn: ({ signal }) => apiRequest<Health>('/health', { signal }),
		refetchInterval: 60_000,
	});
