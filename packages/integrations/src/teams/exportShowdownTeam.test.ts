import { describe, expect, it } from 'vitest';
import { exportShowdownTeam } from './exportShowdownTeam';
import { parseTeamPaste } from './parseTeamPaste';

describe('exportShowdownTeam', () => {
	it('writes each set as Showdown exports it, with only what is known of it', () => {
		const text = exportShowdownTeam([
			{
				species: 'Floette-Eternal',
				item: 'Floettite',
				ability: 'Flower Veil',
				nature: 'Modest',
				evs: { hp: 32, spa: 32, spe: 2 },
				moves: ['Moonblast', '', 'Protect'],
			},
			{ species: 'Basculegion-F', item: null, ability: null, nature: null, evs: null, moves: [] },
		]);

		expect(text).toBe(
			[
				'Floette-Eternal @ Floettite',
				'Ability: Flower Veil',
				'Level: 50',
				'EVs: 32 HP / 32 SpA / 2 Spe',
				'Modest Nature',
				'- Moonblast',
				'- Protect',
				'',
				'Basculegion-F',
				'Level: 50',
			].join('\n')
		);
	});

	it('reads back as the same team', () => {
		const text = exportShowdownTeam([
			{
				species: 'Charizard',
				item: 'Charizardite Y',
				ability: 'Blaze',
				nature: 'Timid',
				evs: { spa: 32, spe: 32 },
				moves: ['Heat Wave', 'Protect'],
			},
		]);

		expect(parseTeamPaste(text)).toEqual([
			expect.objectContaining({
				speciesName: 'Charizard',
				item: 'Charizardite Y',
				nature: 'Timid',
				evs: { spa: 32, spe: 32 },
				moves: ['Heat Wave', 'Protect'],
			}),
		]);
	});
});
