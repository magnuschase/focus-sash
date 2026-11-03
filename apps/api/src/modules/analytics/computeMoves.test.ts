import { describe, expect, it } from 'vitest';
import { computeMoves } from './computeMoves';
import { member, monLookup } from './teamGame.fixture';

const MEMBERS = [
	member(1, 'charizard', { moves: ['Heat Wave', 'Weather Ball', 'Protect', 'Hurricane'] }),
	member(2, 'urshifurapidstrike', {
		baseSpecies: 'Urshifu',
		nickname: null,
		moves: ['Surging Strikes'],
	}),
	member(3, 'raichu', { nickname: 'Sparky', moves: ['Fake Out'] }),
];

describe('computeMoves', () => {
	it("counts the user's side of each replay by in-battle name and marks moves off the paste", () => {
		const moves = computeMoves(
			[
				{
					opponentName: 'Trainer Blue',
					raw: {
						p1: 'Trainer Red',
						p2: 'Trainer Blue',
						p1Moves: [
							{ mon: 'Charizard', move: 'Heat Wave', count: 3 },
							{ mon: 'Charizard', move: 'Solar Beam', count: 1 },
							{ mon: 'Urshifu', move: 'Surging Strikes', count: 2 },
							{ mon: 'Sparky', move: 'Fake Out', count: 1 },
						],
						// The opponent's moves never count.
						p2Moves: [{ mon: 'Charizard', move: 'Heat Wave', count: 9 }],
					},
				},
			],
			MEMBERS,
			[],
			monLookup
		);

		expect(moves.replayGames).toBe(1);
		expect(moves.members[0]).toMatchObject({ displayName: 'Charizard', uses: 4 });
		expect(moves.members[0]?.moves).toEqual([
			{ move: 'Heat Wave', count: 3, pct: 75, inPaste: true },
			{ move: 'Solar Beam', count: 1, pct: 25, inPaste: false },
		]);
		expect(moves.members[1]).toMatchObject({ displayName: 'Urshifu', uses: 2 });
		expect(moves.members[2]).toMatchObject({ displayName: 'Sparky', uses: 1 });
	});
});
