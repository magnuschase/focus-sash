import { describe, expect, it } from 'vitest';
import { parseTeamPaste } from './parseTeamPaste';
import { PasteParseError } from './PasteParseError';

const PASTE = [
	'Glimmy (Glimmora) (F) @ Focus Sash',
	'Ability: Toxic Debris',
	'Level: 50',
	'EVs: 4 HP / 252 SpA / 252 Spe',
	'Timid Nature',
	'IVs: 0 Atk',
	'- Power Gem',
	'- Sludge Bomb',
	'- Spiky Shield',
	'- Mortal Spin',
	'',
	'Urshifu-Rapid-Strike @ Mystic Water',
	'Ability: Unseen Fist',
	'- Surging Strikes',
	'- Close Combat',
	'- Aqua Jet',
	'- Detect',
].join('\r\n');

const set = (species: string) => `${species}\nAbility: Pressure\n- Protect\n`;

describe('parseTeamPaste', () => {
	it('parses nickname, item, ability, nature, spreads and moves', () => {
		const [glimmora, urshifu] = parseTeamPaste(PASTE);

		expect(glimmora).toEqual({
			slot: 1,
			speciesName: 'Glimmora',
			speciesId: 'glimmora',
			nickname: 'Glimmy',
			item: 'Focus Sash',
			ability: 'Toxic Debris',
			nature: 'Timid',
			evs: { hp: 4, spa: 252, spe: 252 },
			ivs: { atk: 0 },
			moves: ['Power Gem', 'Sludge Bomb', 'Spiky Shield', 'Mortal Spin'],
		});
		expect(urshifu).toMatchObject({
			slot: 2,
			speciesId: 'urshifurapidstrike',
			nickname: null,
			nature: null,
			evs: null,
			ivs: null,
		});
	});

	it('accepts LF and CRLF line endings alike', () => {
		expect(parseTeamPaste(PASTE.replaceAll('\r\n', '\n'))).toEqual(parseTeamPaste(PASTE));
	});

	it('rejects an empty paste and teams of more than six', () => {
		expect(() => parseTeamPaste('   ')).toThrow(PasteParseError);
		const seven = ['Pikachu', 'Raichu', 'Eevee', 'Vaporeon', 'Jolteon', 'Flareon', 'Espeon']
			.map(set)
			.join('\n');
		expect(() => parseTeamPaste(seven)).toThrow('at most 6 Pokémon (found 7)');
	});
});
