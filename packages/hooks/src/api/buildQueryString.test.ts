import { describe, expect, it } from 'vitest';
import { buildQueryString } from './buildQueryString';

describe('buildQueryString', () => {
	it('skips empty values and repeats array params', () => {
		expect(
			buildQueryString({ page: 2, q: '', role: undefined, archetypeId: ['sun', 'room'], ots: true })
		).toBe('?page=2&archetypeId=sun&archetypeId=room&ots=true');
	});

	it('returns an empty string when nothing is set', () => {
		expect(buildQueryString({ q: undefined })).toBe('');
	});
});
