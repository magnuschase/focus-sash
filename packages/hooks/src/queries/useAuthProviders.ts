import type { AuthProviders } from '@focus-sash/contracts';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { authProviderKeys } from './queryKeys';

export const useAuthProviders = () =>
	useQuery({
		queryKey: authProviderKeys.all,
		queryFn: ({ signal }) => apiRequest<AuthProviders>('/auth/providers', { signal }),
	});
