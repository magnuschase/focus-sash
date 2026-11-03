import { describe, expect, it } from 'vitest';
import { computeOverview } from './computeOverview';
import { teamGame } from './teamGame.fixture';
import { wilsonLowerBound } from './wilsonLowerBound';

describe('computeOverview', () => {
	it('records games and matches separately, with games per source', () => {
		const set = { matchId: 'set', bestOf: 3, source: 'SHOWDOWN' as const };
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

	// Regression: Bo1 ladder games and an unfinished set made the match count differ from the
	// number of Bo3 sets without saying so.
	it('records Bo3 sets and Bo1 games apart and counts the unfinished sets', () => {
		const game = (
			matchId: string,
			result: 'WIN' | 'LOSS',
			matchResult: 'WIN' | 'LOSS' | null,
			bestOf = 3
		) => teamGame(result, [], [], { matchId, matchResult, bestOf });
		const overview = computeOverview([
			game('won', 'WIN', 'WIN'),
			game('won', 'WIN', 'WIN'),
			game('lost', 'WIN', 'LOSS'),
			game('lost', 'LOSS', 'LOSS'),
			game('lost', 'LOSS', 'LOSS'),
			// Only game 1 of this set was imported.
			game('unfinished', 'WIN', null),
			game('ladder-1', 'WIN', 'WIN', 1),
			game('ladder-2', 'LOSS', 'LOSS', 1),
			game('ladder-3', 'WIN', 'WIN', 1),
		]);

		expect(overview.bo3Sets).toEqual({ games: 2, wins: 1, losses: 1, winPct: 50 });
		expect(overview.unfinishedSets).toBe(1);
		expect(overview.bo1Games).toMatchObject({ games: 3, wins: 2, losses: 1 });
		expect(overview.matches).toMatchObject({ games: 5, wins: 3, losses: 2 });
		expect(overview.games).toMatchObject({ games: 9, wins: 6, losses: 3 });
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
