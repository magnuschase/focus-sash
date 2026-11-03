import { parseReplay } from '@focus-sash/pasrs';
import { describe, expect, it } from 'vitest';
import { loadReplayFixture } from '../../test/loadReplayFixture';
import { toImportedGame } from './toImportedGame';

const game2 = loadReplayFixture('bo3-game2');
const raw = parseReplay(game2, 'https://replay.pokemonshowdown.com/x');

describe('toImportedGame', () => {
	it("reads a Bo3 game from the user's side, with picks in order and mega turns", () => {
		const game = toImportedGame(raw, game2.log, ['trainer red']);

		expect(game).toMatchObject({
			opponentName: 'Trainer Blue',
			result: 'WIN',
			bestOf: 3,
			gameNumber: 2,
			setId: 'bestof3-gen9championsvgc2026regmcbo3-2708520996',
			playedAt: new Date(1793692704 * 1000),
		});
		expect(game?.opponentSix).toHaveLength(6);
		expect(game?.selfPicks.find((pick) => pick.megaEvolved)).toEqual({
			name: 'Charizard',
			megaEvolved: true,
			megaTurn: 1,
		});
		expect(game?.opponentPicks.find((pick) => pick.megaEvolved)).toEqual({
			name: 'Salamence',
			megaEvolved: true,
			megaTurn: 2,
		});
	});

	it('flips the sides for the other player', () => {
		const game = toImportedGame(raw, game2.log, ['Trainer Blue']);

		expect(game).toMatchObject({ opponentName: 'Trainer Red', result: 'LOSS' });
		expect(game?.selfPicks.find((pick) => pick.megaEvolved)?.name).toBe('Salamence');
	});

	it('returns null when none of the names played', () => {
		expect(toImportedGame(raw, game2.log, ['Trainer Green'])).toBeNull();
	});
});
