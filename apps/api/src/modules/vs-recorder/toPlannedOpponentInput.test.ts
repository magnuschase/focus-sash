import type { ParsedPaste } from '@focus-sash/contracts';
import { describe, expect, it } from 'vitest';
import { toPlannedOpponentInput } from './toPlannedOpponentInput';

const paste: ParsedPaste = {
	title: null,
	author: null,
	notes: null,
	members: ['charizard', 'torkoal', 'venusaur'].map((id) => ({
		species: { id, name: id, spriteId: id },
		item: id === 'charizard' ? 'Charizardite Y' : null,
		ability: null,
		nature: null,
		evs: null,
		moves: [],
	})),
};
const TEAM = ['garchomp', 'kingambit', 'sneasler', 'amoonguss', 'basculegion', 'gholdengo'];
const composition = (lead1: string, lead2: string, back1 = '', back2 = '') => ({
	lead1,
	lead2,
	back1,
	back2,
	notes: 'Fake Out Torkoal',
});

describe('toPlannedOpponentInput', () => {
	it('takes the six of the paste and the plans that use only the team’s Pokémon', () => {
		const { input, leftOut } = toPlannedOpponentInput(
			{
				pokepaste: 'https://pokepast.es/0123456789abcdef',
				notes: "Wolfe's Sun\n\nTorkoal sets sun",
				compositions: [
					composition('Sneasler', 'Garchomp', 'Kingambit'),
					composition('Incineroar', 'Garchomp'),
					composition('Sneasler', 'Sneasler'),
					composition('Amoonguss', ''),
				],
			},
			paste,
			TEAM,
			'Opponent plan 1'
		);
		expect(input).toMatchObject({
			name: "Wolfe's Sun",
			pasteUrl: 'https://pokepast.es/0123456789abcdef',
			plans: [{ leads: ['sneasler', 'garchomp'], back: ['kingambit'], notes: 'Fake Out Torkoal' }],
		});
		expect(input.opponentTeam.map((member) => [member.speciesId, member.item])).toEqual([
			['charizard', 'Charizardite Y'],
			['torkoal', null],
			['venusaur', null],
		]);
		expect(leftOut).toBe(3);
	});

	it("names it by the paste's title first, and by its place without a name", () => {
		const plan = {
			pokepaste: 'https://pokepast.es/0123456789abcdef',
			notes: null,
			compositions: [],
		};
		expect(
			toPlannedOpponentInput(plan, { ...paste, title: 'Sun by Wolfe' }, TEAM, 'Opponent plan 2')
				.input.name
		).toBe('Sun by Wolfe');
		expect(toPlannedOpponentInput(plan, paste, TEAM, 'Opponent plan 2').input.name).toBe(
			'Opponent plan 2'
		);
	});
});
