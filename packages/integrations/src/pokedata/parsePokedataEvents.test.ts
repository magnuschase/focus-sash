import { describe, expect, it } from 'vitest';
import { parsePokedataEvents } from './parsePokedataEvents';

const event = (kind: string, title: string, dates: string, id: number) =>
	`<div class="tournament ${kind}" onclick="x"><div class="title">${title}</div><div class="dates">${dates}</div><div class="logo"><img src="a.png" alt=""></div><form method="POST" action="" style="display:none"><input type="hidden" name="id" value="${id}"></form></div>`;

describe('parsePokedataEvents', () => {
	it('reads the VGC tournaments, newest first', () => {
		const html = [
			event('vg', '2026 Older Regional', 'November 1-2, 2025', 1000060),
			event('tcg', '2027 Card Regional', 'October 31-November 1, 2026', 1000079),
			event('vg', '2027 Gdansk Pokémon VGC Regional', 'October 31-November 1, 2026', 1000080),
			event('vg', 'A tournament with odd dates', 'to be announced', 1000090),
		].join('\n');

		expect(parsePokedataEvents(html)).toEqual([
			{
				id: '1000080',
				name: '2027 Gdansk Pokémon VGC Regional',
				startsAt: new Date('2026-10-31T12:00:00Z'),
				endsAt: new Date('2026-11-01T12:00:00Z'),
			},
			{
				id: '1000060',
				name: '2026 Older Regional',
				startsAt: new Date('2025-11-01T12:00:00Z'),
				endsAt: new Date('2025-11-02T12:00:00Z'),
			},
		]);
	});
});
