'use client';

import { useEffect } from 'react';

/**
 * Registers the service worker that keeps the app's pages for offline use (`public/sw.js`), in a
 * production build only: in development it would keep serving code that has changed since.
 */
export const ServiceWorker = () => {
	useEffect(() => {
		if (!('serviceWorker' in navigator)) {
			return;
		}
		if (process.env.NODE_ENV !== 'production') {
			// A worker left here by a production build would serve its old pages and code.
			navigator.serviceWorker
				.getRegistrations()
				.then((registrations) => Promise.all(registrations.map((entry) => entry.unregister())))
				.catch(() => undefined);
			return;
		}
		navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => undefined);
	}, []);
	return null;
};
