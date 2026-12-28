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
		const fromSet = {
			match: 'Watch Trick Room',
			tags: ['Trick Room'],
			hiddenTags: [],
			roundLabel: null,
			opponentTeam: [],
			filed: null,
		};
		expect(notesForReplay(payload, G1)).toEqual({ game: 'Lost the lead', ...fromSet });
		expect(notesForReplay(payload, G2)).toEqual({ game: null, ...fromSet });
	});

	it('finds the match and the game as a team file has them', () => {
		const game = {
			url: G2,
			gameNumber: 2,
			result: 'WIN' as const,
			playedAt: null,
			notes: '',
			videoUrl: null,
			reviewedAt: null,
			picks: [],
			opponentPicks: [],
		};
		const match = {
			opponentName: 'Blue / Gary [US]',
			bestOf: 3 as const,
			playedAt: '2026-11-01T10:00:00.000Z',
			filedByUser: false,
			games: [{ ...game, url: G1, gameNumber: 1 }, game],
			plannedOpponentIds: [],
		};
		const file = { notes: { games: {}, sets: [{ urls: [G1, G2], notes: '', tags: [], match }] } };
		expect(notesForReplay(file, G2)?.filed).toEqual({ match, game });
	});

	it('brings nothing for other replays or imports without notes', () => {
		expect(notesForReplay(payload, `${G1}9`)).toBeNull();
		expect(notesForReplay({ username: 'Trainer Red', formatId: 'x' }, G1)).toBeNull();
		expect(notesForReplay(null, G1)).toBeNull();
	});
});
