import { describe, expect, it } from 'vitest';
import { pickPlayerName } from './pickPlayerName';

const raw = { p1: 'Trainer Red', p2: 'Trainer Blue' };

describe('pickPlayerName', () => {
	it("takes the side that is not the match's opponent", () => {
		expect(pickPlayerName(raw, 'trainer blue', [])).toBe('Trainer Red');
		expect(pickPlayerName(raw, 'Trainer Red', [])).toBe('Trainer Blue');
	});

	it("falls back to the user's Showdown names when the opponent does not tell", () => {
		expect(pickPlayerName(raw, 'Unknown', ['trainerblue'])).toBe('Trainer Blue');
		expect(pickPlayerName({ p1: 'Ash', p2: 'Ash' }, 'Ash', ['ash'])).toBe('Ash');
	});

	it('gives up when neither tells', () => {
		expect(pickPlayerName(raw, 'Unknown', ['Gary'])).toBeNull();
	});
});
