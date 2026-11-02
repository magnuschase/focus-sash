import { useMutation, useQueryClient } from '@tanstack/react-query';
import { authClient } from '../auth/authClient';
import { unwrapAuthResult } from '../auth/unwrapAuthResult';
import { notifyError } from '../api/notifyError';

export interface ISignUpInput {
	name: string;
	email: string;
	password: string;
}

export const useSignUp = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async (input: ISignUpInput) =>
			unwrapAuthResult(await authClient.signUp.email(input)),
		onSuccess: () => queryClient.invalidateQueries(),
		onError: notifyError,
	});
};
