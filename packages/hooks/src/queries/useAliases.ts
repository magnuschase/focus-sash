import type { PlayerAlias } from '@focus-sash/contracts';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { aliasKeys } from './queryKeys';

export const useAliases = () =>
	useQuery({
		queryKey: aliasKeys.all,
		queryFn: ({ signal }) => apiRequest<PlayerAlias[]>('/me/aliases', { signal }),
	});
