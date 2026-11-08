import { useMutation } from '@tanstack/react-query';
import { authClient } from '../auth/authClient';
import { unwrapAuthResult } from '../auth/unwrapAuthResult';
import { notifyError } from '../api/notifyError';

/** Signs out. The caller leaves the page afterwards, which drops what the old session cached. */
export const useSignOut = () =>
	useMutation({
		mutationFn: async () => unwrapAuthResult(await authClient.signOut()),
		onError: notifyError,
	});
