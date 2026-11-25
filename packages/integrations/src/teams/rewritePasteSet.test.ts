import { describe, expect, it } from 'vitest';
import { parseTeamPaste } from './parseTeamPaste';
import { PasteParseError } from './PasteParseError';
import { rewritePasteSet } from './rewritePasteSet';

const PASTE = [
	'Glimmy (Glimmora) (F) @ Focus Sash',
	'Ability: Toxic Debris',
	'Level: 50',
	'EVs: 2 HP / 32 SpA / 32 Spe',
	'Timid Nature',
	'IVs: 0 Atk',
	'- Power Gem',
	'- Sludge Bomb',
	'- Spiky Shield',
	'- Mortal Spin',
	'',
	'Incineroar @ Sitrus Berry',
	'Ability: Intimidate',
	'Shiny: Yes',
	'EVs: 32 HP / 2 Def / 32 SpD',
	'Careful Nature',
	'- Fake Out',
	'- Parting Shot',
].join('\r\n');

describe('rewritePasteSet', () => {
	it('changes the nature and spread of one set and keeps the rest of the paste', () => {
		const text = rewritePasteSet(PASTE, 2, {
			nature: 'Impish',
			evs: { hp: 32, def: 32, spe: 2 },
		});

		const [glimmora, incineroar] = parseTeamPaste(text);
		expect(incineroar).toMatchObject({
			item: 'Sitrus Berry',
			ability: 'Intimidate',
			nature: 'Impish',
			evs: { hp: 32, def: 32, spe: 2 },
			moves: ['Fake Out', 'Parting Shot'],
		});
		expect(glimmora).toEqual(parseTeamPaste(PASTE)[0]);
		expect(text).toContain('Shiny: Yes');
		expect(text).toContain('Level: 50');
	});

	it('leaves out what is cleared and keeps what is not given', () => {
		const text = rewritePasteSet(PASTE, 1, { nature: null });

		const [glimmora] = parseTeamPaste(text);
		expect(glimmora).toMatchObject({ nature: null, evs: { hp: 2, spa: 32, spe: 32 } });
		expect(text).not.toContain('Timid Nature');
		expect(parseTeamPaste(rewritePasteSet(PASTE, 1, { evs: null }))[0]?.evs).toBeNull();
	});

	it('refuses a slot the paste does not have', () => {
		expect(() => rewritePasteSet(PASTE, 3, { nature: 'Bold' })).toThrow(PasteParseError);
	});
});
