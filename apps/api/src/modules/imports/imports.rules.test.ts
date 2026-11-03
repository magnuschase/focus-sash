import { describe, expect, it } from 'vitest';
import { parseReplayLinks, toReplayLinks } from './imports.rules';

const ID = 'gen9championsvgc2026regmcbo3-2708521668';

describe('parseReplayLinks', () => {
	it('keeps each replay once and reports what is not a replay link', () => {
		const { refs, invalid } = parseReplayLinks([
			`https://replay.pokemonshowdown.com/${ID}`,
			'https://pokepast.es/8a4d3c2b1e0f9a77',
			`https://replay.pokemonshowdown.com/${ID}?p2`,
			'gen9championsvgc2026regmc-2708522212-s3cretpw',
		]);

		expect(invalid).toEqual([1]);
		expect(toReplayLinks(refs)).toEqual([
			`https://replay.pokemonshowdown.com/${ID}`,
			'https://replay.pokemonshowdown.com/gen9championsvgc2026regmc-2708522212-s3cretpw',
		]);
	});
});
