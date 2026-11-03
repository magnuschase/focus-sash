import { describe, expect, it } from 'vitest';
import { createConcurrencyLimiter } from './createConcurrencyLimiter';

describe('createConcurrencyLimiter', () => {
	it('keeps at most `limit` tasks in flight and starts the rest in order', async () => {
		const limit = createConcurrencyLimiter(2);
		let active = 0;
		let peak = 0;
		const started: number[] = [];
		const task = (id: number) => async () => {
			started.push(id);
			active += 1;
			peak = Math.max(peak, active);
			await new Promise((resolve) => {
				setTimeout(resolve, 5);
			});
			active -= 1;
			return id;
		};

		const results = await Promise.all([1, 2, 3, 4, 5].map((id) => limit(task(id))));

		expect(results).toEqual([1, 2, 3, 4, 5]);
		expect(started).toEqual([1, 2, 3, 4, 5]);
		expect(peak).toBe(2);
	});

	it('frees the slot of a task that failed', async () => {
		const limit = createConcurrencyLimiter(1);

		await expect(limit(() => Promise.reject(new Error('boom')))).rejects.toThrow('boom');
		await expect(limit(() => Promise.resolve('next'))).resolves.toBe('next');
	});
});
