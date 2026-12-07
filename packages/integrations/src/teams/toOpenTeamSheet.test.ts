import { describe, expect, it } from 'vitest';
import { parseTeamPaste } from './parseTeamPaste';
import { PasteParseError } from './PasteParseError';
import { toOpenTeamSheet } from './toOpenTeamSheet';

const PASTE = [
	'Glimmy (Glimmora) (F) @ Focus Sash',
	'Ability: Toxic Debris',
	'Level: 50',
	'EVs: 2 HP / 32 SpA / 32 Spe',
	'Timid Nature',
	'IVs: 0 Atk',
	'- Power Gem',
	'- Sludge Bomb',
	'',
	'Incineroar @ Sitrus Berry',
	'Ability: Intimidate',
	'EVs: 32 HP / 2 Def / 32 SpD',
	'Careful Nature',
	'- Fake Out',
	'- Parting Shot',
].join('\n');

describe('toOpenTeamSheet', () => {
	it('hides every spread and IV, and keeps the rest of each set with its nature', () => {
		const text = toOpenTeamSheet(PASTE);

		expect(text).not.toMatch(/EVs:|IVs:/);
		const [glimmora, incineroar] = parseTeamPaste(text);
		expect(glimmora).toMatchObject({
			nickname: 'Glimmy',
			item: 'Focus Sash',
			ability: 'Toxic Debris',
			nature: 'Timid',
			evs: null,
			ivs: null,
			moves: ['Power Gem', 'Sludge Bomb'],
		});
		expect(incineroar).toMatchObject({
			item: 'Sitrus Berry',
			nature: 'Careful',
			moves: ['Fake Out', 'Parting Shot'],
		});
		expect(text).toContain('Level: 50');
	});

	it('refuses a paste without Pokémon', () => {
		expect(() => toOpenTeamSheet('')).toThrow(PasteParseError);
	});
});
