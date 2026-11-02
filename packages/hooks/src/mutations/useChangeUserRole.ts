import type { AdminUser, UserRole } from '@focus-sash/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { notifyError } from '../api/notifyError';
import { adminUserKeys } from '../queries/queryKeys';

export interface IChangeUserRoleInput {
	userId: string;
	role: UserRole;
}

export const useChangeUserRole = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ userId, role }: IChangeUserRoleInput) =>
			apiRequest<AdminUser>(`/admin/users/${encodeURIComponent(userId)}/role`, {
				method: 'PATCH',
				body: { role },
			}),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: adminUserKeys.all }),
		onError: notifyError,
	});
};
