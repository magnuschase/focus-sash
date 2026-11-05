import { describe, expect, it } from 'vitest';
import { notesForReplay } from './notesForReplay';

const G1 = 'https://replay.pokemonshowdown.com/gen9championsvgc2026regmc-1';
const G2 = 'https://replay.pokemonshowdown.com/gen9championsvgc2026regmc-2';
const payload = {
	notes: {
		games: { [G1]: 'Lost the lead', [G2]: '  ' },
		sets: [{ urls: [G1, G2], notes: 'Watch Trick Room', tags: ['Trick Room'] }],
	},
};

describe('notesForReplay', () => {
	it("finds a game's notes and its set's notes and tags by the replay's link", () => {
		expect(notesForReplay(payload, G1)).toEqual({
			game: 'Lost the lead',
			match: 'Watch Trick Room',
			tags: ['Trick Room'],
		});
		expect(notesForReplay(payload, G2)).toEqual({
			game: null,
			match: 'Watch Trick Room',
			tags: ['Trick Room'],
		});
	});

	it('brings nothing for other replays or imports without notes', () => {
		expect(notesForReplay(payload, `${G1}9`)).toBeNull();
		expect(notesForReplay({ username: 'Trainer Red', formatId: 'x' }, G1)).toBeNull();
		expect(notesForReplay(null, G1)).toBeNull();
	});
});
