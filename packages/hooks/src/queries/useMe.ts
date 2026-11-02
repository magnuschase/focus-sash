import type { Me } from '@focus-sash/contracts';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { meKeys } from './queryKeys';

export const useMe = () =>
	useQuery({
		queryKey: meKeys.all,
		queryFn: ({ signal }) => apiRequest<Me>('/me', { signal }),
		retry: false,
	});
