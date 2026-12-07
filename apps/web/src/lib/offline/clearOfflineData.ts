import { teamListPlayerStorage } from '../teamList/teamListPlayerStorage';
import { queryPersister } from './queryPersister';

/** The service worker's caches of signed-in pages (`public/sw.js`). */
const PAGES_CACHE_PREFIX = 'focus-sash-pages-';

const deletePageCaches = async () => {
	if (!('caches' in window)) {
		return;
	}
	const keys = await caches.keys();
	await Promise.all(
		keys.filter((key) => key.startsWith(PAGES_CACHE_PREFIX)).map((key) => caches.delete(key))
	);
};

/**
 * Deletes everything kept on this device of the signed-in user: their data, the pages the service
 * worker kept and their details for team sheets. Run on signing out, when the session expires and
 * on the login page, so the next user of the device never sees it. The app's code and images stay.
 */
export const clearOfflineData = async () => {
	teamListPlayerStorage.forget();
	await Promise.allSettled([queryPersister.forget(), deletePageCaches()]);
};
