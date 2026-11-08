import { useMutation } from '@tanstack/react-query';
import { authClient } from '../auth/authClient';
import { unwrapAuthResult } from '../auth/unwrapAuthResult';
import { notifyError } from '../api/notifyError';

export interface ISignInWithDiscordInput {
	/** Where to land once signed in. */
	callbackURL: string;
	/** Where to come back when it fails, with an `error` code in the query. */
	errorCallbackURL: string;
}

/** Sends the browser to Discord, which brings it back signed in or to the error URL. */
export const useSignInWithDiscord = () =>
	useMutation({
		mutationFn: async (input: ISignInWithDiscordInput) =>
			unwrapAuthResult(await authClient.signIn.social({ provider: 'discord', ...input })),
		onError: notifyError,
	});
