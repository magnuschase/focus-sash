import { describe, expect, it } from 'vitest';
import { takeLinksFromNotes } from './takeLinksFromNotes';

const replay = (id: string) =>
	`https://replay.pokemonshowdown.com/gen9championsvgc2026regmcbo3-${id}`;

describe('takeLinksFromNotes', () => {
	it('takes each line’s link with the rest of the line as its note, and keeps the notes', () => {
		const notes = [
			'Lead Charizard + Venusaur, then:',
			'- T1: Heat Wave + Sleep Powder',
			`- ${replay('2715750990')} - no switch, went great`,
			`- ${replay('2715752539')} (in t3 should be heat wave)`,
			`watch this: ${replay('2715754693')}.`,
			'',
			'Back them with Archaludon.',
		].join('\n');

		expect(takeLinksFromNotes(notes, 10)).toEqual({
			notes:
				'Lead Charizard + Venusaur, then:\n- T1: Heat Wave + Sleep Powder\n\nBack them with Archaludon.',
			links: [
				{ url: replay('2715750990'), note: 'no switch, went great' },
				{ url: replay('2715752539'), note: 'in t3 should be heat wave' },
				{ url: replay('2715754693'), note: 'watch this' },
			],
		});
	});

	it('drops a heading all of whose lines were links, and the blank lines around them', () => {
		const notes = [
			'Gameplan: control Dragonite.',
			'',
			'Replays:',
			`- ${replay('2715760937')}`,
			`- https://www.youtube.com/watch?v=abc123&t=754s (from the regional)`,
		].join('\n');

		expect(takeLinksFromNotes(notes, 10)).toEqual({
			notes: 'Gameplan: control Dragonite.',
			links: [
				{ url: replay('2715760937'), note: '' },
				{ url: 'https://www.youtube.com/watch?v=abc123&t=754s', note: 'from the regional' },
			],
		});
	});

	it('takes no more links than there is room for, leaving the other lines', () => {
		const notes = `- ${replay('1')}\n- ${replay('2')}\n- ${replay('3')}`;

		expect(takeLinksFromNotes(notes, 2)).toEqual({
			notes: `- ${replay('3')}`,
			links: [
				{ url: replay('1'), note: '' },
				{ url: replay('2'), note: '' },
			],
		});
		expect(takeLinksFromNotes('No links here.', 10)).toEqual({
			notes: 'No links here.',
			links: [],
		});
	});
});
