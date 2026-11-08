import { clearSession } from '@focus-sash/hooks';
import { SESSION_EXPIRED_PARAM } from './sessionExpiredParam';
import { sessionLeaving } from './sessionLeaving';

/**
 * Runs when the API rejects the session: clears the cookies and does a full navigation to /login,
 * which also drops every cached query of the old session. Concurrent 401s trigger it only once.
 */
export const handleSessionExpired = async () => {
	if (sessionLeaving.current) {
		return;
	}
	sessionLeaving.current = true;
	await clearSession();
	const next = `${window.location.pathname}${window.location.search}`;
	window.location.replace(`/login?${SESSION_EXPIRED_PARAM}=1&next=${encodeURIComponent(next)}`);
};
