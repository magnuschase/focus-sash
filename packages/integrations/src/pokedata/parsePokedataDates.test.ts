import { describe, expect, it } from 'vitest';
import { isPokedataTournamentFinished } from './isPokedataTournamentFinished';
import { parsePokedataDates } from './parsePokedataDates';

describe('parsePokedataDates', () => {
	it.each([
		['November 7, 2026', '2026-11-07', '2026-11-07'],
		['October 9-11, 2026', '2026-10-09', '2026-10-11'],
		['October 31-November 1, 2026', '2026-10-31', '2026-11-01'],
		['February 27-March 1, 2026', '2026-02-27', '2026-03-01'],
	])('reads %s', (text, start, end) => {
		expect(parsePokedataDates(text)).toEqual({
			startsAt: new Date(`${start}T12:00:00Z`),
			endsAt: new Date(`${end}T12:00:00Z`),
		});
	});

	it.each(['soon', 'Smarch 3, 2026', ''])('gives up on "%s"', (text) => {
		expect(parsePokedataDates(text)).toBeNull();
	});
});

describe('isPokedataTournamentFinished', () => {
	const endsAt = new Date('2026-11-01T12:00:00Z');

	it('waits a day and a half after the last day', () => {
		expect(isPokedataTournamentFinished(endsAt, new Date('2026-11-02T23:59:00Z'))).toBe(false);
		expect(isPokedataTournamentFinished(endsAt, new Date('2026-11-03T00:00:00Z'))).toBe(true);
	});
});
