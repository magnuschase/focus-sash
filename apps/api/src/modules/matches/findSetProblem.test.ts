import { describe, expect, it } from 'vitest';
import { findSetProblem } from './findSetProblem';

describe('findSetProblem', () => {
	it('accepts a Bo1, a decided Bo3 and a set still being played', () => {
		expect(findSetProblem(1, ['WIN'])).toBeNull();
		expect(findSetProblem(3, ['WIN', 'LOSS', 'WIN'])).toBeNull();
		expect(findSetProblem(3, ['LOSS', 'LOSS'])).toBeNull();
		expect(findSetProblem(3, ['WIN', null])).toBeNull();
	});

	it('refuses a game after the set was decided', () => {
		expect(findSetProblem(3, ['WIN', 'WIN', 'LOSS'])).toEqual({
			code: 'SET_ALREADY_DECIDED',
			message: 'The set was decided in game 2',
			field: 'games.2',
		});
	});

	it('refuses a Bo1 with more games and a result missing before the last game', () => {
		expect(findSetProblem(1, ['WIN', 'LOSS'])?.code).toBe('INVALID_GAMES');
		expect(findSetProblem(3, [null, 'WIN'])).toMatchObject({
			code: 'INVALID_GAMES',
			field: 'games.0',
		});
	});
});
