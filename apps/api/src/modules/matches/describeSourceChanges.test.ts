import type { ISourceState } from '@focus-sash/db';
import { describe, expect, it } from 'vitest';
import { describeSourceChanges } from './describeSourceChanges';

const member = (speciesId: string, item: string | null = null) => ({
	speciesId,
	item,
	ability: null,
	nature: null,
	moves: [],
});
const state: ISourceState = {
	opponentName: 'Blue',
	roundLabel: 'Sunday Cup · Swiss R3',
	bestOf: 3,
	result: 'WIN',
	games: ['WIN', 'WIN'],
	opponentTeam: [member('charizard', 'Charizardite Y'), member('torkoal')],
};
const nameOf = (speciesId: string) => `${speciesId.charAt(0).toUpperCase()}${speciesId.slice(1)}`;

describe('describeSourceChanges', () => {
	it('names every field the source would change', () => {
		expect(
			describeSourceChanges(
				state,
				{
					...state,
					opponentName: 'Blue (VGC)',
					result: 'LOSS',
					games: ['WIN', 'LOSS', 'LOSS'],
					opponentTeam: [member('charizard', 'Charizardite Y'), member('venusaur')],
				},
				nameOf
			)
		).toEqual([
			'Opponent: Blue → Blue (VGC)',
			'Result: win → loss',
			'Games: W W → W L L',
			'Their team: Charizard, Torkoal → Charizard, Venusaur',
		]);
	});

	it('names the sets that changed in the same six, and nothing for the same state', () => {
		expect(
			describeSourceChanges(
				state,
				{ ...state, opponentTeam: [member('charizard', 'Charizardite X'), member('torkoal')] },
				nameOf
			)
		).toEqual(['Their sets: Charizard']);
		expect(describeSourceChanges(state, state, nameOf)).toEqual([]);
		// Stored as JSON, a set may come back with its keys in another order.
		const reordered = state.opponentTeam.map(({ moves, nature, ability, item, speciesId }) => ({
			moves,
			nature,
			ability,
			item,
			speciesId,
		}));
		expect(describeSourceChanges(state, { ...state, opponentTeam: reordered }, nameOf)).toEqual([]);
	});
});
