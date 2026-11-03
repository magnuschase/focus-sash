/** Runs the given tasks one after another, in the order they were queued. */
export const createSerialQueue = () => {
	let tail: Promise<unknown> = Promise.resolve();
	return <T>(task: () => Promise<T>): Promise<T> => {
		const result = tail.then(task);
		tail = result.catch(() => undefined);
		return result;
	};
};
