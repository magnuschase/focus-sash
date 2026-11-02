import { authClient } from './authClient';

/**
 * Removes the session cookies. Works even when the server no longer knows the session
 * (Better Auth answers sign-out with cleared cookies either way).
 */
export const clearSession = async () => {
	await authClient.signOut().catch(() => undefined);
};
