import { describe, expect, it } from 'vitest';
import { ShowdownMovesSchema } from './moves.schema';
import { toMoveRecords } from './toMoveRecords';

describe('toMoveRecords', () => {
	it('keeps the moves that can come up and leaves out Z-moves, Max moves and fan-made ones', () => {
		const moves = ShowdownMovesSchema.parse({
			fakeout: { num: 252, name: 'Fake Out', type: 'Normal', category: 'Physical' },
			hiddenpower: {
				num: 237,
				name: 'Hidden Power',
				type: 'Normal',
				category: 'Special',
				isNonstandard: 'Past',
			},
			breakneckblitz: {
				num: 622,
				name: 'Breakneck Blitz',
				type: 'Normal',
				category: 'Physical',
				isZ: 'Normalium Z',
				isNonstandard: 'Past',
			},
			maxstrike: { num: 0, name: 'Max Strike', type: 'Normal', category: 'Physical', isMax: true },
			paleowave: {
				num: 0,
				name: 'Paleo Wave',
				type: 'Rock',
				category: 'Special',
				isNonstandard: 'CAP',
			},
		});

		expect(toMoveRecords(moves)).toEqual([
			{
				id: 'fakeout',
				num: 252,
				name: 'Fake Out',
				type: 'Normal',
				category: 'Physical',
				isNonstandard: null,
			},
			{
				id: 'hiddenpower',
				num: 237,
				name: 'Hidden Power',
				type: 'Normal',
				category: 'Special',
				isNonstandard: 'Past',
			},
		]);
	});
});
