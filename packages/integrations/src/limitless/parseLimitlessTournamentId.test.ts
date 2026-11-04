import { describe, expect, it } from 'vitest';
import { parseLimitlessTournamentId } from './parseLimitlessTournamentId';

describe('parseLimitlessTournamentId', () => {
	it.each([
		['6adef5e191617679e84a118f', '6adef5e191617679e84a118f'],
		[
			'https://play.limitlesstcg.com/tournament/6ADEF5E191617679E84A118F',
			'6adef5e191617679e84a118f',
		],
		[
			'play.limitlesstcg.com/tournament/6adef5e191617679e84a118f/standings',
			'6adef5e191617679e84a118f',
		],
		[
			' https://play.limitlesstcg.com/tournament/6adef5e191617679e84a118f?tab=pairings ',
			'6adef5e191617679e84a118f',
		],
	])('reads the id from %s', (text, id) => {
		expect(parseLimitlessTournamentId(text)).toBe(id);
	});

	it.each([
		'https://limitlesstcg.com/tournaments/123',
		'https://play.limitlesstcg.com/tournaments',
		'abc',
	])('returns null for %s', (text) => {
		expect(parseLimitlessTournamentId(text)).toBeNull();
	});
});
