import { describe, expect, it } from 'vitest';
import { createBattleNameLookup } from '../../common/showdown/createBattleNameLookup';
import { findOffPasteMoves } from './findOffPasteMoves';
import type { ITeamMemberMoves } from './MatchesRepository.interface';

const ARCHALUDON: ITeamMemberMoves = {
	slot: 1,
	speciesId: 'archaludon',
	speciesName: 'Archaludon',
	baseSpecies: 'Archaludon',
	spriteId: 'archaludon',
	nickname: null,
	moves: ['Electro Shot', 'Dragon Pulse', 'Flash Cannon', 'Protect'],
};
const memberOf = createBattleNameLookup([ARCHALUDON], (member) => member.speciesName);

describe('findOffPasteMoves', () => {
	it('keeps the moves a member used that are not in its paste, and every move of a Pokémon off the team', () => {
		expect(
			findOffPasteMoves(
				[
					{ mon: 'Archaludon', move: 'Electro Shot', count: 2 },
					{ mon: 'Archaludon', move: 'Snarl', count: 1 },
					{ mon: 'Incineroar', move: 'Fake Out', count: 1 },
				],
				memberOf
			)
		).toEqual([
			{ member: ARCHALUDON, battleName: 'Archaludon', move: 'Snarl', count: 1 },
			{ member: null, battleName: 'Incineroar', move: 'Fake Out', count: 1 },
		]);
	});
});
