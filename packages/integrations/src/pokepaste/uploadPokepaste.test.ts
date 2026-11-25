import { describe, expect, it, vi } from 'vitest';
import type { FetchLike } from '../http/fetchJson';
import { HttpError } from '../http/HttpError';
import { uploadPokepaste } from './uploadPokepaste';

const redirectTo = (location: string) =>
	new Response(null, { status: 303, headers: { Location: location } });

describe('uploadPokepaste', () => {
	it('posts the form fields once, with CRLF line breaks, and returns the new paste’s link', async () => {
		const fetchImpl = vi.fn<FetchLike>(() => Promise.resolve(redirectTo('/8a4d3c2b1e0f9a77')));

		await expect(
			uploadPokepaste(
				{
					paste: 'Pikachu @ Light Ball\n- Protect\n\nRaichu\r\n- Fake Out\n',
					title: 'Sun Room',
					author: 'ash',
					notes: 'Format: gen9championsvgc2026regmc',
				},
				{ fetchImpl }
			)
		).resolves.toBe('https://pokepast.es/8a4d3c2b1e0f9a77');

		expect(fetchImpl).toHaveBeenCalledTimes(1);
		const [url, init] = fetchImpl.mock.calls[0] ?? [];
		expect(url).toBe('https://pokepast.es/create');
		expect(init).toMatchObject({ method: 'POST', redirect: 'manual' });
		expect(Object.fromEntries(new URLSearchParams(init?.body as string))).toEqual({
			title: 'Sun Room',
			// pokepast.es only finds the sets and their lines between "\r\n".
			paste: 'Pikachu @ Light Ball\r\n- Protect\r\n\r\nRaichu\r\n- Fake Out\r\n',
			author: 'ash',
			notes: 'Format: gen9championsvgc2026regmc',
		});
	});

	it('sends empty optional fields as its form does', async () => {
		const fetchImpl = vi.fn<FetchLike>(() => Promise.resolve(redirectTo('/8a4d3c2b1e0f9a77')));

		await uploadPokepaste({ paste: 'Pikachu' }, { fetchImpl });

		const [, init] = fetchImpl.mock.calls[0] ?? [];
		expect(Object.fromEntries(new URLSearchParams(init?.body as string))).toEqual({
			title: '',
			paste: 'Pikachu',
			author: '',
			notes: '',
		});
	});

	it('fails with what pokepast.es said when it does not create the paste', async () => {
		const fetchImpl = vi.fn<FetchLike>(() =>
			Promise.resolve(new Response('No (or Invalid) Paste\n', { status: 400 }))
		);

		const upload = uploadPokepaste({ paste: '' }, { fetchImpl });

		await expect(upload).rejects.toBeInstanceOf(HttpError);
		await expect(upload).rejects.toMatchObject({ status: 400, reason: 'No (or Invalid) Paste' });
		expect(fetchImpl).toHaveBeenCalledTimes(1);
	});

	it('fails on a redirect that is not to a paste', async () => {
		const fetchImpl = vi.fn<FetchLike>(() => Promise.resolve(redirectTo('/')));

		await expect(uploadPokepaste({ paste: 'Pikachu' }, { fetchImpl })).rejects.toBeInstanceOf(
			HttpError
		);
	});
});
