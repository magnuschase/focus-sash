import { useMutation } from '@tanstack/react-query';
import { notifyError } from '../api/notifyError';
import { authClient } from '../auth/authClient';
import { unwrapAuthResult } from '../auth/unwrapAuthResult';

/**
 * Deletes the signed-in account for good. Without a password, Better Auth requires a recent sign-in.
 * The caller leaves the page afterwards, which drops what the old session cached.
 */
export const useDeleteAccount = () =>
	useMutation({
		mutationFn: async (password?: string) =>
			unwrapAuthResult(await authClient.deleteUser(password ? { password } : {})),
		onError: notifyError,
	});
