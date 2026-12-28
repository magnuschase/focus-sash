import { useMutation } from '@tanstack/react-query';
import { AUTH_ERROR_CODE } from '../auth/AuthErrorCode.enum';
import { authClient } from '../auth/authClient';
import { hasAuthErrorCode } from '../auth/hasAuthErrorCode';
import { unwrapAuthResult } from '../auth/unwrapAuthResult';
import { notifyError } from '../api/notifyError';

export interface IResetPasswordInput {
	/** From the e-mailed link; works once. */
	token: string;
	newPassword: string;
}

/**
 * Sets a new password, which ends every session of the account. The caller handles a link that no
 * longer works (`INVALID_TOKEN`); other errors are toasts.
 */
export const useResetPassword = () =>
	useMutation({
		mutationFn: async (input: IResetPasswordInput) =>
			unwrapAuthResult(await authClient.resetPassword(input)),
		onError: (error) => {
			if (!hasAuthErrorCode(error, AUTH_ERROR_CODE.InvalidToken)) {
				notifyError(error);
			}
		},
	});
