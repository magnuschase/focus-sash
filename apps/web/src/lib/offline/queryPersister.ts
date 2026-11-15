import type { PersistedClient, Persister } from '@tanstack/react-query-persist-client';
import { offlineStore } from './offlineStore';

const KEY = 'queries';

/** Set once the data was wiped (signing out): nothing is kept again until the page is left. */
let forgotten = false;

/**
 * Keeps the app's queries in IndexedDB, so what the user saw last opens without a network. A
 * convenience: when storage fails, nothing is kept and the app works as it does online.
 */
export const queryPersister: Persister & { forget: () => Promise<void> } = {
	persistClient: async (client: PersistedClient) => {
		if (forgotten) {
			return;
		}
		try {
			await offlineStore.set(KEY, client);
		} catch {
			// Not kept: the app still works online.
		}
	},
	restoreClient: async () => {
		try {
			return await offlineStore.get<PersistedClient>(KEY);
		} catch {
			return undefined;
		}
	},
	removeClient: async () => {
		try {
			await offlineStore.delete(KEY);
		} catch {
			// Nothing to remove when storage fails.
		}
	},
	/** Deletes what is kept and keeps nothing more on this page, e.g. while it signs out. */
	forget: async () => {
		forgotten = true;
		await queryPersister.removeClient();
	},
};
