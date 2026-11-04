/** Entries kept at most; the oldest goes first. */
const MAX_ENTRIES = 50;

/**
 * `load` with its results kept for `ttlMs` by key, so paging through a tournament's standings asks
 * Limitless once. Failures are not kept.
 */
export const cachedFor = <T>(ttlMs: number, load: (key: string) => Promise<T>) => {
	const cache = new Map<string, { until: number; value: Promise<T> }>();
	return (key: string): Promise<T> => {
		const now = Date.now();
		const hit = cache.get(key);
		if (hit && hit.until > now) {
			return hit.value;
		}
		const value = load(key);
		cache.delete(key);
		cache.set(key, { until: now + ttlMs, value });
		if (cache.size > MAX_ENTRIES) {
			const [oldest] = cache.keys();
			if (oldest !== undefined) {
				cache.delete(oldest);
			}
		}
		value.catch(() => cache.delete(key));
		return value;
	};
};
