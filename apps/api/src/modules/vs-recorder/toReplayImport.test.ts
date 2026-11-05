import { VsRecorderExportSchema } from '@focus-sash/contracts';
import { describe, expect, it } from 'vitest';
import { regulationCode } from './regulationCode';
import { toReplayImport } from './toReplayImport';

const R = 'https://replay.pokemonshowdown.com/gen9championsvgc2026regmc';

const data = VsRecorderExportSchema.parse({
	version: '1.0',
	team: { name: 'Sand', pokepaste: null, regulation: 'VGC 2026 Regulation M-C' },
	replays: [
		{ url: `${R}-1`, notes: 'Lost the lead' },
		{ url: `${R}-2-secretpw?p2`, notes: '  ' },
		{ url: 'https://example.com/not-a-replay' },
		{ url: `${R}-3`, notes: null },
	],
	matches: [
		{
			opponent: 'Blue',
			notes: 'Watch TR',
			tags: ['Trick Room'],
			replayUrls: [`${R}-1`, `${R}-2-secretpw`],
		},
	],
});

describe('toReplayImport', () => {
	it('imports every replay once, in canonical links, with its own and its set’s notes', () => {
		expect(toReplayImport(data)).toEqual({
			urls: [`${R}-1`, `${R}-2-secretpw`, `${R}-3`],
			invalid: 1,
			notes: {
				games: { [`${R}-1`]: 'Lost the lead' },
				sets: [{ urls: [`${R}-1`, `${R}-2-secretpw`], notes: 'Watch TR', tags: ['Trick Room'] }],
			},
		});
	});

	it('brings no notes when the export has none', () => {
		const bare = { ...data, replays: data.replays.slice(3), matches: [] };
		expect(toReplayImport(bare).notes).toBeNull();
	});
});

describe('regulationCode', () => {
	it("reads VS Recorder's regulation as the app writes it", () => {
		expect(regulationCode('VGC 2026 Regulation M-C')).toBe('M-C');
		expect(regulationCode('VGC 2025 Regulation h')).toBe('H');
		expect(regulationCode('Doubles OU')).toBeNull();
		expect(regulationCode(null)).toBeNull();
	});
});
