import { sessionLeaving } from './sessionLeaving';

/**
 * Signs out and does a full navigation to /login, which also drops every cached query of the old
 * session. Marked from the start: a request still on its way will be refused, and that is no
 * expired session.
 */
export const signOutAndLeave = async (signOut: () => Promise<unknown>) => {
	sessionLeaving.current = true;
	try {
		await signOut();
	} catch (error) {
		sessionLeaving.current = false;
		throw error;
	}
	window.location.replace('/login');
};
