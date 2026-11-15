import type { ParsedPaste } from '@focus-sash/contracts';
import { describe, expect, it } from 'vitest';
import { toPastedOpponent } from './toPastedOpponent';

const LINK = 'https://pokepast.es/00000000000000aa';

const paste = (extra: Partial<ParsedPaste> = {}): ParsedPaste => ({
	title: null,
	author: null,
	notes: null,
	members: ['Charizard', 'Torkoal', 'Venusaur'].map((name) => ({
		species: { id: name.toLowerCase(), name, spriteId: name.toLowerCase() },
		item: name === 'Charizard' ? 'Charizardite Y' : null,
		ability: null,
		nature: null,
		evs: name === 'Torkoal' ? { hp: 32 } : null,
		moves: ['Protect'],
	})),
	...extra,
});

describe('toPastedOpponent', () => {
	it('keeps the six with its sets, the notes and the link, with no plans', () => {
		expect(toPastedOpponent(paste({ notes: 'Sun up turn 1' }), LINK, 'AMBER')).toEqual({
			name: 'Charizard & Torkoal',
			notes: 'Sun up turn 1',
			color: 'AMBER',
			opponentTeam: [
				{
					speciesId: 'charizard',
					item: 'Charizardite Y',
					ability: null,
					nature: null,
					evs: null,
					moves: ['Protect'],
				},
				{
					speciesId: 'torkoal',
					item: null,
					ability: null,
					nature: null,
					evs: { hp: 32 },
					moves: ['Protect'],
				},
				{
					speciesId: 'venusaur',
					item: null,
					ability: null,
					nature: null,
					evs: null,
					moves: ['Protect'],
				},
			],
			plans: [],
			pasteUrl: LINK,
		});
	});

	it('names it by the title, else the author, within the length of a name', () => {
		const name = (extra: Partial<ParsedPaste>) => toPastedOpponent(paste(extra), LINK, null).name;

		expect(name({ title: ' Sun Room ', author: 'Wolfe' })).toBe('Sun Room');
		expect(name({ title: '  ', author: 'Wolfe Glick' })).toBe('Wolfe Glick');
		// Cut at 60 characters, without the space left at its end.
		expect(name({ title: `${'Sun '.repeat(15)}Room` })).toBe('Sun '.repeat(15).trim());
	});
});
