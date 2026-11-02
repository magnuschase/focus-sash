import { useMutation, useQueryClient } from '@tanstack/react-query';
import { authClient } from '../auth/authClient';
import { unwrapAuthResult } from '../auth/unwrapAuthResult';
import { notifyError } from '../api/notifyError';

export const useSignOut = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async () => unwrapAuthResult(await authClient.signOut()),
		onSuccess: () => queryClient.clear(),
		onError: notifyError,
	});
};
