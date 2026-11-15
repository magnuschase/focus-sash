import { describe, expect, it, vi } from 'vitest';
import type { FetchLike } from '../http/fetchJson';
import { fetchPokepaste, parsePokepasteId } from './fetchPokepaste';
import { findPokepasteLinks } from './findPokepasteLinks';

describe('parsePokepasteId', () => {
	it.each([
		['https://pokepast.es/8a4d3c2b1e0f9a77', '8a4d3c2b1e0f9a77'],
		['pokepast.es/8A4D3C2B1E0F9A77/raw', '8a4d3c2b1e0f9a77'],
		['http://www.pokepast.es/8a4d3c2b1e0f9a77/json/', '8a4d3c2b1e0f9a77'],
	])('reads the id from %s', (url, id) => {
		expect(parsePokepasteId(url)).toBe(id);
	});

	it.each(['https://pastebin.com/8a4d3c2b', 'https://pokepast.es/', 'not a url'])(
		'returns null for %s',
		(url) => {
			expect(parsePokepasteId(url)).toBeNull();
		}
	);
});

describe('findPokepasteLinks', () => {
	it('finds pastes anywhere in pasted text, once each, in order', () => {
		const text = [
			'Top 8: https://pokepast.es/8a4d3c2b1e0f9a77, pokepast.es/00000000000000BB.',
			'<a href="https://pokepast.es/8a4d3c2b1e0f9a77/raw">again</a>',
			'https://pastebin.com/8a4d3c2b https://replay.pokemonshowdown.com/gen9vgc2026-1',
			'(http://www.pokepast.es/00000000000000cc/json/)',
		].join('\n');

		expect(findPokepasteLinks(text)).toEqual([
			'https://pokepast.es/8a4d3c2b1e0f9a77',
			'https://pokepast.es/00000000000000bb',
			'https://pokepast.es/00000000000000cc',
		]);
		expect(findPokepasteLinks('no links here')).toEqual([]);
	});
});

describe('fetchPokepaste', () => {
	it('fetches the JSON endpoint and fills in missing metadata', async () => {
		const fetchImpl = vi.fn<FetchLike>(() =>
			Promise.resolve(
				new Response(JSON.stringify({ paste: 'Pikachu\n- Protect' }), { status: 200 })
			)
		);

		await expect(fetchPokepaste('8a4d3c2b1e0f9a77', { fetchImpl })).resolves.toEqual({
			title: '',
			author: '',
			notes: '',
			paste: 'Pikachu\n- Protect',
		});
		expect(fetchImpl.mock.calls[0]?.[0]).toBe('https://pokepast.es/8a4d3c2b1e0f9a77/json');
	});
});
