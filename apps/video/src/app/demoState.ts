/** What a page may change while it is shown: the tournaments followed and what it keeps in the browser. */
const followed = new Set<string>();
const stored = new Map<string, string>();

/** Render tabs share the browser's storage, and a click in one must not change the page in another. */
const storage: Storage = {
	get length() {
		return stored.size;
	},
	clear: () => stored.clear(),
	getItem: (key) => stored.get(key) ?? null,
	key: (index) => [...stored.keys()][index] ?? null,
	removeItem: (key) => stored.delete(key),
	setItem: (key, value) => stored.set(key, value),
};

export const demoState = {
	followed,
	storage,
	/** Back to how the data was captured. */
	reset: () => {
		followed.clear();
		stored.clear();
	},
};
