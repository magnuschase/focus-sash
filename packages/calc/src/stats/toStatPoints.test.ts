import { describe, expect, it } from 'vitest';
import { toStatPoints } from './toStatPoints';

describe('toStatPoints', () => {
	it('fills in every stat', () => {
		expect(toStatPoints({ hp: 32, spe: 2 })).toEqual({
			hp: 32,
			atk: 0,
			def: 0,
			spa: 0,
			spd: 0,
			spe: 2,
		});
	});

	it('gives zeros for no spread', () => {
		expect(toStatPoints(null).hp).toBe(0);
	});

	it('converts a spread written in EVs', () => {
		expect(toStatPoints({ hp: 252, atk: 4, spe: 252 })).toMatchObject({ hp: 32, atk: 1, spe: 32 });
	});
});
