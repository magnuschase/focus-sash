import { describe, expect, it } from 'vitest';
import { computeOverview } from './computeOverview';
import { teamGame } from './teamGame.fixture';
import { wilsonLowerBound } from './wilsonLowerBound';

describe('computeOverview', () => {
	it('records games and matches separately, with games per source', () => {
		const set = { matchId: 'set', source: 'SHOWDOWN' as const };
		const overview = computeOverview([
			{
				...teamGame('WIN', [], [], { ...set, playedAt: '2026-11-01T10:00:00Z' }),
				matchResult: 'LOSS',
			},
			{
				...teamGame('LOSS', [], [], { ...set, playedAt: '2026-11-01T10:10:00Z' }),
				matchResult: 'LOSS',
			},
			{
				...teamGame('LOSS', [], [], { ...set, playedAt: '2026-11-01T10:20:00Z' }),
				matchResult: 'LOSS',
			},
			teamGame('WIN', [], [], { source: 'CHAMPIONS_MANUAL', playedAt: '2026-11-02T18:00:00Z' }),
		]);

		expect(overview.games).toEqual({ games: 4, wins: 2, losses: 2, winPct: 50 });
		expect(overview.matches).toEqual({ games: 2, wins: 1, losses: 1, winPct: 50 });
		expect(overview.lastPlayedAt).toBe('2026-11-02T18:00:00.000Z');
		expect(overview.sources).toEqual([
			{ source: 'SHOWDOWN', games: 3 },
			{ source: 'CHAMPIONS_MANUAL', games: 1 },
		]);
	});

	it('has no win rate without games', () => {
		expect(computeOverview([]).games).toEqual({ games: 0, wins: 0, losses: 0, winPct: null });
	});
});

describe('wilsonLowerBound', () => {
	it('ranks a long good record above one lucky game', () => {
		expect(wilsonLowerBound(1, 1)).toBeCloseTo(0.21, 2);
		expect(wilsonLowerBound(20, 25)).toBeCloseTo(0.61, 2);
		expect(wilsonLowerBound(0, 0)).toBe(0);
	});
});
