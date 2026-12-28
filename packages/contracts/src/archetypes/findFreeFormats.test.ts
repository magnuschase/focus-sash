import { describe, expect, it } from 'vitest';
import { appliesToFormat } from './appliesToFormat';
import { findFreeFormats } from './findFreeFormats';
import { shareFormats } from './shareFormats';

describe('appliesToFormat', () => {
	it('applies to every format unless restricted to some', () => {
		expect(appliesToFormat([], 'regmd')).toBe(true);
		expect(appliesToFormat(['regmc', 'regmd'], 'regmd')).toBe(true);
		expect(appliesToFormat(['regmc'], 'regmd')).toBe(false);
	});
});

describe('shareFormats', () => {
	it('shares every format with an archetype that is not restricted', () => {
		expect(shareFormats([], [])).toBe(true);
		expect(shareFormats([], ['regmc'])).toBe(true);
		expect(shareFormats(['regmc'], [])).toBe(true);
	});

	it('shares a format when both are restricted to it', () => {
		expect(shareFormats(['regmb', 'regmc'], ['regmc', 'regmd'])).toBe(true);
		expect(shareFormats(['regmb', 'regmc'], ['regmd'])).toBe(false);
	});
});

describe('findFreeFormats', () => {
	it('keeps the formats wanted when no other archetype has the name', () => {
		expect(findFreeFormats('regmd', [], [])).toEqual([]);
		expect(findFreeFormats('regmd', ['regmc', 'regmd'], [])).toEqual(['regmc', 'regmd']);
	});

	it('leaves the formats of others of the name to them', () => {
		expect(findFreeFormats('regmd', [], [['regmc']])).toEqual(['regmd']);
		expect(findFreeFormats('regmd', ['regmb', 'regmc', 'regmd'], [['regmc'], ['regmb']])).toEqual([
			'regmd',
		]);
	});
});
