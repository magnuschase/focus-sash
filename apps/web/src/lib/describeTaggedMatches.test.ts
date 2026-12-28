import type { Format } from '@focus-sash/contracts';
import { describe, expect, it } from 'vitest';
import { describeTaggedMatches } from './describeTaggedMatches';

const formats = [
	{ id: 'regmc', regulation: 'M-C' },
	{ id: 'regmd', regulation: 'M-D' },
] as Format[];
const both = {
	matches: 24,
	matchesByFormat: [
		{ formatId: 'regmc', matches: 23 },
		{ formatId: 'regmd', matches: 1 },
	],
};

describe('describeTaggedMatches', () => {
	it('tells the regulations apart when it tags matches of several', () => {
		expect(describeTaggedMatches(both, formats)).toBe(
			'24 matches tagged (Reg M-C: 23, Reg M-D: 1)'
		);
		expect(
			describeTaggedMatches(
				{ matches: 19, matchesByFormat: [{ formatId: 'regmc', matches: 19 }] },
				formats
			)
		).toBe('19 matches tagged');
		expect(describeTaggedMatches({ matches: 0, matchesByFormat: [] }, formats)).toBe(
			'0 matches tagged'
		);
	});

	it('counts only the matches of the regulation shown', () => {
		expect(describeTaggedMatches(both, formats, 'regmd')).toBe('1 match tagged');
		expect(describeTaggedMatches(both, formats, 'regmb')).toBe('0 matches tagged');
	});
});
