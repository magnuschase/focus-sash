import { MutationObserver } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import { ApiRequestError } from './ApiRequestError';
import { createQueryClient } from './createQueryClient';

const sessionRejected = new ApiRequestError(401, 'UNAUTHORIZED', 'Authentication required');

describe('createQueryClient', () => {
	it('calls onUnauthorized when a query fails because the session was rejected', async () => {
		const onUnauthorized = vi.fn();
		const client = createQueryClient({ onUnauthorized });

		await expect(
			client.fetchQuery({ queryKey: ['me'], queryFn: () => Promise.reject(sessionRejected) })
		).rejects.toBe(sessionRejected);

		expect(onUnauthorized).toHaveBeenCalledTimes(1);
	});

	it('calls onUnauthorized for mutations too', async () => {
		const onUnauthorized = vi.fn();
		const client = createQueryClient({ onUnauthorized });
		const observer = new MutationObserver(client, {
			mutationFn: () => Promise.reject(sessionRejected),
		});

		await expect(observer.mutate()).rejects.toBe(sessionRejected);

		expect(onUnauthorized).toHaveBeenCalledTimes(1);
	});

	it('ignores other errors, including a wrong password on sign-in', async () => {
		const onUnauthorized = vi.fn();
		const client = createQueryClient({ onUnauthorized });
		const errors = [
			new ApiRequestError(401, 'INVALID_EMAIL_OR_PASSWORD', 'Invalid email or password'),
			new ApiRequestError(403, 'FORBIDDEN', 'Forbidden'),
			new Error('network down'),
		];

		await Promise.all(
			errors.map((failure, index) =>
				client
					.fetchQuery({
						queryKey: ['other', index],
						queryFn: () => Promise.reject(failure),
						// Network errors are retried with back-off by default; not needed here.
						retry: false,
					})
					.catch(() => undefined)
			)
		);

		expect(onUnauthorized).not.toHaveBeenCalled();
	});
});
