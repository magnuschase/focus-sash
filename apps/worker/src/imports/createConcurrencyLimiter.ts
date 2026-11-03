/** Runs the given tasks with at most `limit` in flight; the rest wait in order. */
export const createConcurrencyLimiter = (limit: number) => {
	let active = 0;
	const waiting: Array<() => void> = [];
	const release = () => {
		active -= 1;
		waiting.shift()?.();
	};
	return async <T>(task: () => Promise<T>): Promise<T> => {
		if (active >= limit) {
			await new Promise<void>((resolve) => {
				waiting.push(resolve);
			});
		}
		active += 1;
		try {
			return await task();
		} finally {
			release();
		}
	};
};
