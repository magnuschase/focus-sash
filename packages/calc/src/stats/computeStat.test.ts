import { describe, expect, it } from 'vitest';
import { computeMaxHp } from './computeMaxHp';
import { computeStat } from './computeStat';

describe('Champions stats', () => {
	it('adds Stat Points one for one at level 50', () => {
		expect(computeStat(100, 0, 'Serious', 'at')).toBe(120);
		expect(computeStat(100, 32, 'Serious', 'at')).toBe(152);
	});

	it('applies the nature after the Stat Points', () => {
		expect(computeStat(100, 32, 'Adamant', 'at')).toBe(167);
		expect(computeStat(100, 32, 'Adamant', 'sa')).toBe(136);
	});

	it('computes HP, and leaves a base of 1 alone', () => {
		expect(computeMaxHp(100, 32)).toBe(207);
		expect(computeMaxHp(1, 32)).toBe(1);
	});
});
