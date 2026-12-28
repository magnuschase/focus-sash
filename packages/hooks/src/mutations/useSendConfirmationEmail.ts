import { useMutation } from '@tanstack/react-query';
import { authClient } from '../auth/authClient';
import { unwrapAuthResult } from '../auth/unwrapAuthResult';
import { notifyError } from '../api/notifyError';

/** Sends another confirmation link; succeeds whether or not the address is waiting for one. */
export const useSendConfirmationEmail = () =>
	useMutation({
		mutationFn: async (email: string) =>
			unwrapAuthResult(await authClient.sendVerificationEmail({ email })),
		onError: notifyError,
	});
