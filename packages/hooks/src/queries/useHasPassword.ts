import { useQuery } from '@tanstack/react-query';
import { authClient } from '../auth/authClient';
import { unwrapAuthResult } from '../auth/unwrapAuthResult';
import { meKeys } from './queryKeys';

const PASSWORD_PROVIDER = 'credential';

/** Whether the signed-in account has a password; one made with Discord does not. */
export const useHasPassword = () =>
	useQuery({
		queryKey: meKeys.signInMethods,
		queryFn: async () =>
			unwrapAuthResult(await authClient.listAccounts()).some(
				(account) => account.providerId === PASSWORD_PROVIDER
			),
	});
