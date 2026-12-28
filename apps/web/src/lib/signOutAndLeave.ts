import { clearOfflineData } from './offline/clearOfflineData';
import { sessionLeaving } from './sessionLeaving';

/**
 * Signs out, deletes what was kept on this device for offline use and does a full navigation to
 * `to` (the login page), which also drops every cached query of the old session. Marked from the start: a request
 * still on its way will be refused, and that is no expired session.
 */
export const signOutAndLeave = async (signOut: () => Promise<unknown>, to = '/login') => {
	sessionLeaving.current = true;
	try {
		await signOut();
	} catch (error) {
		sessionLeaving.current = false;
		throw error;
	}
	await clearOfflineData();
	window.location.replace(to);
};
