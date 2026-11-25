import { VsRecorderExportSchema } from '@focus-sash/contracts';
import { describe, expect, it } from 'vitest';
import { toVsRecorderExport } from './toVsRecorderExport';
import type { IExportGameRecord } from './VsRecorderRepository.interface';

const game = (set: Partial<IExportGameRecord>): IExportGameRecord => ({
	matchId: 'set',
	bestOf: 3,
	opponentName: 'Trainer Blue',
	matchNotes: '',
	gameNumber: 1,
	result: 'WIN',
	notes: '',
	playedAt: new Date('2026-11-01T10:00:00.000Z'),
	replayId: 'gen9championsvgc2026regmc-1',
	replayPassword: null,
	log: '|j|☆Trainer Red',
	...set,
});

const exported = toVsRecorderExport({
	team: {
		id: 'team',
		name: 'Sand',
		pasteUrl: 'pokepast.es/8A4D3C2B1E0F9A77/raw',
		formatName: '[Gen 9 Champions] VGC 2026 Reg M-C',
		regulation: 'M-C',
	},
	showdownNames: ['Trainer Red'],
	games: [
		game({
			gameNumber: 2,
			result: 'LOSS',
			replayId: 'gen9championsvgc2026regmc-2',
			notes: 'Lost to TR',
		}),
		game({ replayPassword: 'secret', matchNotes: 'Watch for Trick Room' }),
		game({
			matchId: 'bo1',
			bestOf: 1,
			opponentName: 'Rival',
			result: null,
			replayId: 'gen9championsvgc2026regmc-3',
			notes: 'Forfeited turn 1',
			matchNotes: 'Laddering',
			playedAt: new Date('2026-11-02T08:30:00.000Z'),
		}),
	],
	tags: new Map([['set', ['Trick Room']]]),
	plans: [
		{
			name: "Wolfe's Sun",
			notes: 'Torkoal sets sun',
			pasteUrl: 'https://pokepast.es/0123456789abcdef',
			plans: [
				{
					leads: ['Sneasler', 'Garchomp'],
					back: ['Kingambit'],
					notes: 'Fake Out Torkoal',
					links: [
						{ url: 'https://replay.pokemonshowdown.com/gen9championsvgc2026regmc-1', note: '' },
						{ url: 'https://youtu.be/abc123', note: 'from the regional' },
					],
				},
			],
		},
	],
	exportedAt: new Date('2026-11-05T12:00:00.000Z'),
});

describe('toVsRecorderExport', () => {
	it('writes the team with its regulation, names and dates as VS Recorder does', () => {
		expect(exported).toMatchObject({
			version: '1.0',
			exportedAt: '2026-11-05T12:00:00.000',
			team: {
				name: 'Sand',
				pokepaste: 'https://pokepast.es/8a4d3c2b1e0f9a77',
				regulation: 'VGC 2026 Regulation M-C',
				showdownUsernames: ['Trainer Red'],
			},
		});
		// What it writes, it reads back.
		expect(VsRecorderExportSchema.parse(exported)).toEqual(exported);
	});

	it('exports every replay, a Bo3 set as a match and a Bo1 note on its replay', () => {
		expect(exported.replays.map((replay) => [replay.url, replay.result, replay.notes])).toEqual([
			['https://replay.pokemonshowdown.com/gen9championsvgc2026regmc-2', 'loss', 'Lost to TR'],
			['https://replay.pokemonshowdown.com/gen9championsvgc2026regmc-1-secretpw', 'win', ''],
			[
				'https://replay.pokemonshowdown.com/gen9championsvgc2026regmc-3',
				null,
				'Forfeited turn 1\n\nLaddering',
			],
		]);
		expect(exported.replays[2]?.date).toBe('2026-11-02T08:30:00.000');
		expect(exported.matches).toEqual([
			{
				opponent: 'Trainer Blue',
				notes: 'Watch for Trick Room',
				tags: ['Trick Room'],
				replayUrls: [
					'https://replay.pokemonshowdown.com/gen9championsvgc2026regmc-1-secretpw',
					'https://replay.pokemonshowdown.com/gen9championsvgc2026regmc-2',
				],
			},
		]);
	});

	it('exports a pasted planned opponent with its name in the notes, and its plans’ links', () => {
		expect(exported.opponentPlans).toEqual([
			{
				pokepaste: 'https://pokepast.es/0123456789abcdef',
				notes: "Wolfe's Sun\n\nTorkoal sets sun",
				compositions: [
					{
						lead1: 'Sneasler',
						lead2: 'Garchomp',
						back1: 'Kingambit',
						back2: '',
						notes: [
							'Fake Out Torkoal',
							'',
							'- https://replay.pokemonshowdown.com/gen9championsvgc2026regmc-1',
							'- https://youtu.be/abc123 (from the regional)',
						].join('\n'),
					},
				],
			},
		]);
	});
});
