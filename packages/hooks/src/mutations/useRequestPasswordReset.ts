import { useMutation } from '@tanstack/react-query';
import { authClient } from '../auth/authClient';
import { unwrapAuthResult } from '../auth/unwrapAuthResult';
import { notifyError } from '../api/notifyError';

/** E-mails a link to choose a new password; succeeds whether or not the address has an account. */
export const useRequestPasswordReset = () =>
	useMutation({
		mutationFn: async (email: string) =>
			unwrapAuthResult(await authClient.requestPasswordReset({ email })),
		onError: notifyError,
	});
