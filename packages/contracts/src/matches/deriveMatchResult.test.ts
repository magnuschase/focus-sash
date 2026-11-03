import { describe, expect, it } from 'vitest';
import { deriveMatchResult } from './deriveMatchResult';

describe('deriveMatchResult', () => {
	it.each([
		[1, ['WIN'], 'WIN'],
		[1, [null], null],
		[3, ['LOSS', 'WIN'], null],
		[3, ['LOSS', 'WIN', 'WIN'], 'WIN'],
		[3, ['LOSS', 'LOSS'], 'LOSS'],
	] as const)('Bo%i with %j is %s', (bestOf, results, expected) => {
		expect(deriveMatchResult(bestOf, [...results])).toBe(expected);
	});
});
