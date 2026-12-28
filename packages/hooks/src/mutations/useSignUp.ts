import { useMutation } from '@tanstack/react-query';
import { authClient } from '../auth/authClient';
import { unwrapAuthResult } from '../auth/unwrapAuthResult';
import { notifyError } from '../api/notifyError';

export interface ISignUpInput {
	name: string;
	email: string;
	password: string;
}

/** Creates an account, which can sign in once the link e-mailed to it is opened. */
export const useSignUp = () =>
	useMutation({
		mutationFn: async (input: ISignUpInput) =>
			unwrapAuthResult(await authClient.signUp.email(input)),
		onError: notifyError,
	});
