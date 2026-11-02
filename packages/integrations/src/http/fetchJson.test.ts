import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { fetchJson, fetchText, type FetchLike } from './fetchJson';
import { HttpError } from './HttpError';

const Schema = z.object({ ok: z.boolean() });

const respond = (status: number, body: unknown = { ok: true }) =>
	new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const fakeFetch = (...responses: Array<Response | Error>) => {
	const queue = [...responses];
	return vi.fn<FetchLike>(() => {
		const next = queue.shift();
		return next instanceof Error ? Promise.reject(next) : Promise.resolve(next ?? respond(500));
	});
};

describe('fetchJson', () => {
	it('retries server errors and network failures, then returns the parsed body', async () => {
		const fetchImpl = fakeFetch(respond(503), new TypeError('fetch failed'), respond(200));

		await expect(
			fetchJson('https://x.test', Schema, { fetchImpl, retryDelayMs: 0 })
		).resolves.toEqual({
			ok: true,
		});
		expect(fetchImpl).toHaveBeenCalledTimes(3);
	});

	it('does not retry client errors', async () => {
		const fetchImpl = fakeFetch(respond(404));

		await expect(
			fetchJson('https://x.test', Schema, { fetchImpl, retryDelayMs: 0 })
		).rejects.toEqual(new HttpError('https://x.test', 404));
		expect(fetchImpl).toHaveBeenCalledTimes(1);
	});

	it('does not retry a response that fails validation', async () => {
		const fetchImpl = fakeFetch(respond(200, { ok: 'yes' }));

		await expect(
			fetchJson('https://x.test', Schema, { fetchImpl, retryDelayMs: 0 })
		).rejects.toMatchObject({ name: 'ZodError' });
		expect(fetchImpl).toHaveBeenCalledTimes(1);
	});

	it('sends a User-Agent identifying the app', async () => {
		const fetchImpl = fakeFetch(respond(200));

		await fetchJson('https://x.test', Schema, { fetchImpl });

		const init = fetchImpl.mock.calls[0]?.[1];
		expect(new Headers(init?.headers).get('User-Agent')).toMatch(/^FocusSash\//);
	});

	it('reads text documents with the same retry behaviour', async () => {
		const fetchImpl = fakeFetch(respond(502), new Response('exports.X = {};', { status: 200 }));

		await expect(fetchText('https://x.test/data.js', { fetchImpl, retryDelayMs: 0 })).resolves.toBe(
			'exports.X = {};'
		);
		expect(fetchImpl).toHaveBeenCalledTimes(2);
	});
});
