import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseShowdownItems } from './parseShowdownItems';
import { toItemRecords } from './toItemRecords';

const SAMPLE = readFileSync(new URL('./__fixtures__/items.sample.txt', import.meta.url), 'utf8');

describe('Showdown items', () => {
	it('parses the items.js literal without evaluating it', () => {
		const items = parseShowdownItems(SAMPLE);

		expect(Object.keys(items)).toEqual([
			'leftovers',
			'charizarditey',
			'garchompitez',
			'focussash',
			'crucibellite',
		]);
		expect(items.leftovers).toMatchObject({ name: 'Leftovers', spritenum: 242 });
	});

	it('rejects files that are not the expected data file', () => {
		expect(() => parseShowdownItems('alert("hi")')).toThrow('Unexpected items.js format');
	});

	it('maps items with icon index and mega form, dropping CAP items', () => {
		const records = toItemRecords(parseShowdownItems(SAMPLE));

		expect(records.map((record) => record.id)).toEqual([
			'leftovers',
			'charizarditey',
			'garchompitez',
			'focussash',
		]);
		expect(records.find((record) => record.id === 'garchompitez')).toEqual({
			id: 'garchompitez',
			num: expect.any(Number) as number,
			name: 'Garchompite Z',
			spriteNum: 501,
			megaEvolvesTo: 'Garchomp-Mega-Z',
			champions: false,
			isNonstandard: 'Future',
		});
		expect(records.find((record) => record.id === 'leftovers')?.megaEvolvesTo).toBeNull();
	});

	it('marks the items Pokémon Champions has', () => {
		const records = toItemRecords(
			parseShowdownItems(SAMPLE),
			new Set(['focussash', 'garchompitez'])
		);

		expect(records.filter((record) => record.champions).map((record) => record.id)).toEqual([
			'garchompitez',
			'focussash',
		]);
	});
});
