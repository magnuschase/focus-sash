import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AUTH_ERROR_CODE } from '../auth/AuthErrorCode.enum';
import { authClient } from '../auth/authClient';
import { hasAuthErrorCode } from '../auth/hasAuthErrorCode';
import { unwrapAuthResult } from '../auth/unwrapAuthResult';
import { notifyError } from '../api/notifyError';

export interface ISignInInput {
	email: string;
	password: string;
}

/** The caller handles an unconfirmed address (`EMAIL_NOT_VERIFIED`); other errors are toasts. */
export const useSignIn = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async (input: ISignInInput) =>
			unwrapAuthResult(await authClient.signIn.email(input)),
		onSuccess: () => queryClient.invalidateQueries(),
		onError: (error) => {
			if (!hasAuthErrorCode(error, AUTH_ERROR_CODE.EmailNotVerified)) {
				notifyError(error);
			}
		},
	});
};
