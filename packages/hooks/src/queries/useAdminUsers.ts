import type { AdminUserPage, AdminUsersQuery } from '@focus-sash/contracts';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { adminUserKeys } from './queryKeys';

export const useAdminUsers = (query: Partial<AdminUsersQuery>) =>
	useQuery({
		queryKey: adminUserKeys.list(query),
		queryFn: ({ signal }) => apiRequest<AdminUserPage>('/admin/users', { query, signal }),
		placeholderData: keepPreviousData,
	});
