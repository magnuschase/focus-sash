'use client';

import { useSyncExternalStore } from 'react';

const subscribe = (onChange: () => void) => {
	window.addEventListener('online', onChange);
	window.addEventListener('offline', onChange);
	return () => {
		window.removeEventListener('online', onChange);
		window.removeEventListener('offline', onChange);
	};
};

const isOnline = () => navigator.onLine;

// The server renders the page as online; the browser tells otherwise right after.
const isOnlineOnServer = () => true;

/** Whether the browser has a network, as it reports it (it can be online with a bad one). */
export const useOnline = () => useSyncExternalStore(subscribe, isOnline, isOnlineOnServer);
