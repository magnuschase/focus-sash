/** Runs `task` for every item with at most `limit` tasks in flight; resolves when all have settled. */
export const runWithConcurrency = async <T>(
	items: T[],
	limit: number,
	task: (item: T) => Promise<void>
) => {
	let next = 0;
	const lane = async (): Promise<void> => {
		const index = next;
		next += 1;
		const item = items[index];
		if (index >= items.length || item === undefined) {
			return;
		}
		await task(item);
		await lane();
	};
	await Promise.all(Array.from({ length: Math.min(limit, items.length) }, lane));
};
