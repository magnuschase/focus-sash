'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

/**
 * Asks the service worker to keep each page the user opens, so it opens offline too: the app goes
 * from page to page without loading them, so the worker would only see the first one. It keeps each
 * page at most every half hour, and drops the pages of another build (`public/sw.js`).
 */
export const KeepVisitedPages = () => {
	const pathname = usePathname();
	useEffect(() => {
		if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) {
			return;
		}
		const url = `${window.location.pathname}${window.location.search}`;
		navigator.serviceWorker.ready
			.then((registration) =>
				registration.active?.postMessage({
					type: 'KEEP_PAGE',
					url,
					build: process.env.NEXT_PUBLIC_BUILD_ID,
				})
			)
			.catch(() => undefined);
	}, [pathname]);
	return null;
};
