import { describe, expect, it } from 'vitest';
import type { CalcMember } from '@/lib/calc/CalcMember.type';
import { toTeamListPokemon } from './toTeamListPokemon';

const CHARIZARD: CalcMember = {
	species: { name: 'Charizard', spriteId: 'charizard' },
	item: 'Charizardite Y',
	ability: 'Blaze',
	nature: 'Timid',
	evs: { hp: 2, spa: 32, spe: 32 },
	moves: ['Heat Wave', 'Solar Beam', 'Weather Ball', 'Protect'],
};

describe('toTeamListPokemon', () => {
	it('gives the stats before the mega evolution', () => {
		expect(toTeamListPokemon(CHARIZARD)).toEqual({
			name: 'Charizard',
			statAlignment: 'Timid',
			ability: 'Blaze',
			item: 'Charizardite Y',
			moves: CHARIZARD.moves,
			// Base 78/84/78/109/85/100.
			stats: [155, 93, 98, 161, 105, 167],
		});
	});

	it.each([
		['nature', { nature: null }],
		['Stat Points', { evs: null }],
		['known species', { species: { name: 'Missingno.', spriteId: 'missingno' } }],
	])('leaves the stats open without a %s', (_missing, change) => {
		expect(toTeamListPokemon({ ...CHARIZARD, ...change }).stats).toBeNull();
	});
});
