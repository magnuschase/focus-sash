/*
 * Focus Sash's service worker: keeps the app's pages and code so that what the user opened before
 * opens without a network. The data itself is kept by the app (its queries, in IndexedDB); the API
 * is never cached here, and neither are other sites (their sprites stay in the browser's cache).
 *
 * Changing this file updates the worker of every user; raise VERSION to drop what older ones kept.
 */
const VERSION = 'v1';
const STATIC_CACHE = `focus-sash-static-${VERSION}`;
/** Pages of a signed-in user: the app deletes every `focus-sash-pages-*` cache on signing out. */
const PAGES_CACHE = `focus-sash-pages-${VERSION}`;
/** What the worker remembers between runs: the build of the app the kept pages come from. */
const META_CACHE = `focus-sash-meta-${VERSION}`;
const BUILD_KEY = '/__focus-sash-build__';
const OFFLINE_PAGE = '/offline.html';
/** How long a page may take on a bad network before the one kept is shown instead. */
const PAGE_TIMEOUT_MS = 4000;
/** A page the app asks to keep is fetched again at most this often. */
const PAGE_REFRESH_MS = 30 * 60 * 1000;
/** Code of past deploys is left behind as new deploys come; the oldest goes past this many. */
const MAX_STATIC_ENTRIES = 400;
const MAX_PAGES = 100;
/** Opened from links in e-mails, whose addresses can let someone into an account: never kept. */
const NEVER_KEPT = ['/confirm-email', '/forgot-password', '/reset-password'];

self.addEventListener('install', (event) => {
	event.waitUntil(
		caches
			.open(STATIC_CACHE)
			.then((cache) => cache.add(OFFLINE_PAGE))
			.then(() => self.skipWaiting())
	);
});

self.addEventListener('activate', (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) =>
				Promise.all(
					keys
						.filter(
							(key) =>
								key.startsWith('focus-sash-') &&
								![STATIC_CACHE, PAGES_CACHE, META_CACHE].includes(key)
						)
						.map((key) => caches.delete(key))
				)
			)
			.then(() => self.clients.claim())
	);
});

/** Next varies pages by its own navigation headers; a kept page answers any request for its URL. */
const PAGE_MATCH = { ignoreVary: true };

/** Deletes the oldest entries of a cache past `max` (a cache keeps the order they were put in). */
const trim = async (cache, max) => {
	const keys = await cache.keys();
	await Promise.all(keys.slice(0, Math.max(0, keys.length - max)).map((key) => cache.delete(key)));
};

/** Code and fonts of a deploy never change under the same name: kept once fetched. */
const cacheFirst = async (request) => {
	const cache = await caches.open(STATIC_CACHE);
	const cached = await cache.match(request);
	if (cached) {
		return cached;
	}
	const response = await fetch(request);
	if (response.ok) {
		await cache.put(request, response.clone());
		await trim(cache, MAX_STATIC_ENTRIES);
	}
	return response;
};

/** Images and the like of the app itself: the one kept at once, updated for next time. */
const staleWhileRevalidate = async (event) => {
	const cache = await caches.open(STATIC_CACHE);
	const cached = await cache.match(event.request);
	const fresh = fetch(event.request).then(async (response) => {
		if (response.ok) {
			await cache.put(event.request, response.clone());
		}
		return response;
	});
	if (cached) {
		event.waitUntil(fresh.catch(() => undefined));
		return cached;
	}
	return fresh;
};

/** A page worth keeping: the page itself, not an error or a redirect (to the login, signed out). */
const isKeepable = (response) => response.ok && response.type === 'basic' && !response.redirected;

const keep = async (cache, key, response) => {
	await cache.put(key, response);
	await trim(cache, MAX_PAGES);
};

/**
 * Pages come from the network, and are kept for when it is gone or too slow. A page never opened
 * before shows the offline page.
 */
const networkFirstPage = async (event) => {
	const cache = await caches.open(PAGES_CACHE);
	const fromNetwork = fetch(event.request).then(async (response) => {
		if (isKeepable(response)) {
			await keep(cache, event.request, response.clone());
		}
		return response;
	});
	event.waitUntil(fromNetwork.catch(() => undefined));
	const cached = await cache.match(event.request, PAGE_MATCH);
	const offline = async () => (await caches.match(OFFLINE_PAGE)) ?? Response.error();
	if (!cached) {
		return fromNetwork.catch(offline);
	}
	const slow = new Promise((resolve) => {
		setTimeout(() => resolve(cached), PAGE_TIMEOUT_MS);
	});
	return Promise.race([fromNetwork, slow]).catch(() => cached);
};

/**
 * Keeps a page the user opened within the app: the app navigates without loading pages, so it
 * asks for each one it shows (`KEEP_PAGE`), and the page is fetched as a whole to open offline.
 */
const keepPage = async (href) => {
	const url = new URL(href, self.location.origin);
	if (url.origin !== self.location.origin) {
		return;
	}
	const cache = await caches.open(PAGES_CACHE);
	const kept = await cache.match(url.href, PAGE_MATCH);
	const keptAt = Date.parse(kept?.headers.get('date') ?? '');
	if (kept && Date.now() - keptAt < PAGE_REFRESH_MS) {
		return;
	}
	try {
		const response = await fetch(url.href, {
			credentials: 'same-origin',
			headers: { Accept: 'text/html' },
		});
		if (isKeepable(response)) {
			await keep(cache, url.href, response);
		}
	} catch {
		// Offline or unreachable: the page kept before, if any, stays.
	}
};

/**
 * Drops every kept page when the app is of another build than the pages: a page loads the code of
 * its own build, which would not read the data the app keeps now (it is kept per build) and would
 * delete it. Pages and data then always come from the same build.
 */
const forBuild = async (build) => {
	if (typeof build !== 'string' || !build) {
		return;
	}
	const meta = await caches.open(META_CACHE);
	const kept = await meta.match(BUILD_KEY);
	if ((await kept?.text()) !== build) {
		await caches.delete(PAGES_CACHE);
		await meta.put(BUILD_KEY, new Response(build));
	}
};

/** The app's requests, one after another: a new build's pages are never dropped once kept. */
let queue = Promise.resolve();
const inTurn = (task) => {
	queue = queue.then(task, task);
	return queue;
};

self.addEventListener('message', (event) => {
	const { data } = event;
	if (data?.type === 'KEEP_PAGE' && typeof data.url === 'string') {
		event.waitUntil(
			inTurn(async () => {
				await forBuild(data.build);
				await keepPage(data.url);
			})
		);
	}
});

self.addEventListener('fetch', (event) => {
	const { request } = event;
	if (request.method !== 'GET') {
		return;
	}
	const url = new URL(request.url);
	// Other sites (Showdown's sprites) and the API: left to the browser and to the app.
	if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) {
		return;
	}
	if (NEVER_KEPT.includes(url.pathname)) {
		return;
	}
	if (request.mode === 'navigate') {
		event.respondWith(networkFirstPage(event));
		return;
	}
	if (url.pathname.startsWith('/_next/static/')) {
		event.respondWith(cacheFirst(request));
		return;
	}
	if (['image', 'font', 'manifest'].includes(request.destination)) {
		event.respondWith(staleWhileRevalidate(event));
	}
	// The rest (a page's data for the app's own navigation) goes to the network: when it fails, Next
	// opens the page itself, and that comes from the pages kept above.
});
