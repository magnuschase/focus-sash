import { describe, expect, it } from 'vitest';
import { findGameOrderProblem } from './findGameOrderProblem';

const GAMES = ['game-1', 'game-2', 'game-3'];

describe('findGameOrderProblem', () => {
	it('lets an edit keep, leave out or add games after the ones noted', () => {
		expect(findGameOrderProblem(GAMES, GAMES)).toBeNull();
		expect(findGameOrderProblem(GAMES, ['game-2', 'game-3'])).toBeNull();
		expect(findGameOrderProblem(GAMES.slice(0, 1), ['game-1', undefined])).toBeNull();
	});

	it('refuses games out of order, of another match or new ones before old ones', () => {
		expect(findGameOrderProblem(GAMES, ['game-2', 'game-1'])).toBe('Games keep their order');
		expect(findGameOrderProblem(GAMES, ['game-1', 'game-1'])).toBe('Games keep their order');
		expect(findGameOrderProblem(GAMES, ['other'])).toBe('A game is not one of this match');
		expect(findGameOrderProblem(GAMES, [undefined, 'game-1'])).toBe(
			'New games go after the games already noted'
		);
	});
});
