const DB_NAME = 'focus-sash';
const STORE = 'offline';

let opened: Promise<IDBDatabase> | null = null;

const open = () => {
	opened ??= new Promise<IDBDatabase>((resolve, reject) => {
		const request = indexedDB.open(DB_NAME, 1);
		request.onupgradeneeded = () => {
			request.result.createObjectStore(STORE);
		};
		request.onsuccess = () => resolve(request.result);
		request.onerror = () => reject(request.error ?? new Error('IndexedDB could not be opened'));
	}).catch((error: unknown) => {
		// Tried again next time: a private window may refuse it now and allow it later.
		opened = null;
		throw error;
	});
	return opened;
};

const run = async <T>(
	mode: IDBTransactionMode,
	action: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> => {
	const db = await open();
	return new Promise<T>((resolve, reject) => {
		const request = action(db.transaction(STORE, mode).objectStore(STORE));
		request.onsuccess = () => resolve(request.result);
		request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'));
	});
};

/**
 * What the app keeps on this device for offline use, by key, in IndexedDB (values are stored as
 * they are, without turning them into text). Every call may fail, e.g. in a private window.
 */
export const offlineStore = {
	get: <T>(key: string) => run('readonly', (store) => store.get(key) as IDBRequest<T | undefined>),
	set: (key: string, value: unknown) => run('readwrite', (store) => store.put(value, key)),
	delete: (key: string) => run('readwrite', (store) => store.delete(key)),
};
