import { useMutation, useQueryClient } from '@tanstack/react-query';
import { authClient } from '../auth/authClient';
import { unwrapAuthResult } from '../auth/unwrapAuthResult';
import { notifyError } from '../api/notifyError';

export interface ISignInInput {
	email: string;
	password: string;
}

export const useSignIn = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async (input: ISignInInput) =>
			unwrapAuthResult(await authClient.signIn.email(input)),
		onSuccess: () => queryClient.invalidateQueries(),
		onError: notifyError,
	});
};
