import { afterEach, describe, expect, it, vi } from 'vitest';
import { cachedFor } from './cachedFor';

describe('cachedFor', () => {
	afterEach(() => {
		vi.useRealTimers();
	});

	it('loads a key once while it is fresh, and again once it is not', async () => {
		vi.useFakeTimers();
		const load = vi.fn((key: string) => Promise.resolve(`${key}!`));
		const cached = cachedFor(60_000, load);
		expect(await cached('a')).toBe('a!');
		expect(await cached('a')).toBe('a!');
		expect(load).toHaveBeenCalledTimes(1);
		vi.advanceTimersByTime(60_001);
		await cached('a');
		expect(load).toHaveBeenCalledTimes(2);
	});

	it('does not keep a failure', async () => {
		const load = vi
			.fn<(key: string) => Promise<string>>()
			.mockRejectedValueOnce(new Error('down'))
			.mockResolvedValue('up');
		const cached = cachedFor(60_000, load);
		await expect(cached('a')).rejects.toThrow('down');
		await Promise.resolve();
		expect(await cached('a')).toBe('up');
	});
});
