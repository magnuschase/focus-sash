import type { AdminUser } from '@focus-sash/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { notifyError } from '../api/notifyError';
import { adminUserKeys } from '../queries/queryKeys';

export interface ISetUserActiveInput {
	userId: string;
	active: boolean;
}

export const useSetUserActive = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ userId, active }: ISetUserActiveInput) =>
			apiRequest<AdminUser>(
				`/admin/users/${encodeURIComponent(userId)}/${active ? 'reactivate' : 'deactivate'}`,
				{ method: 'POST' }
			),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: adminUserKeys.all }),
		onError: notifyError,
	});
};
