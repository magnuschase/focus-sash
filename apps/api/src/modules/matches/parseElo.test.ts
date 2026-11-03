import { describe, expect, it } from 'vitest';
import { parseElo } from './parseElo';

describe('parseElo', () => {
	it('reads ladder ratings and leaves out the markers for missing ones', () => {
		expect(parseElo('1261')).toBe(1261);
		expect(parseElo('?')).toBeNull();
		expect(parseElo('---')).toBeNull();
		expect(parseElo(undefined)).toBeNull();
	});
});
