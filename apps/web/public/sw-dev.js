/*
 * What the development server answers for /sw.js (see next.config.ts): a production build run on
 * the same address leaves its service worker behind, which would serve its old pages and code to the
 * development server. The browser takes this as that worker's new version, which deletes the
 * caches, removes itself and reloads the pages it held.
 */
self.addEventListener('install', () => {
	self.skipWaiting();
});

self.addEventListener('activate', (event) => {
	event.waitUntil(
		(async () => {
			const keys = await caches.keys();
			await Promise.all(
				keys.filter((key) => key.startsWith('focus-sash-')).map((key) => caches.delete(key))
			);
			await self.registration.unregister();
			const windows = await self.clients.matchAll({ type: 'window' });
			await Promise.all(windows.map((client) => client.navigate(client.url)));
		})()
	);
});
