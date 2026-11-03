import { describe, expect, it } from 'vitest';
import { computeMatchups, MIN_ENCOUNTERS } from './computeMatchups';
import { monLookup, teamGame } from './teamGame.fixture';

const SIX = ['incineroar', 'kingambit', 'sneasler', 'amoonguss', 'basculegion', 'pelipper'];

describe('computeMatchups', () => {
	it('counts the record against teams with it, when it was brought and how often it was', () => {
		const matchups = computeMatchups(
			[
				teamGame('WIN', [], ['incineroar', 'kingambit'], { six: SIX }),
				teamGame('LOSS', [], ['incineroar', 'sneasler'], { six: SIX }),
				teamGame('WIN', [], ['amoonguss', 'kingambit'], { six: SIX }),
				// A manual note without the opponent's six still counts what they brought.
				teamGame('LOSS', [], ['incineroar', 'gholdengo']),
			],
			monLookup
		);

		const row = (speciesId: string) => matchups.table.find((r) => r.mon.speciesId === speciesId);
		expect(row('incineroar')).toMatchObject({
			vs: { games: 4, wins: 2, losses: 2, winPct: 50 },
			brought: { games: 3, wins: 1, losses: 2 },
			attendancePct: 75,
		});
		expect(row('pelipper')).toMatchObject({
			vs: { games: 3, wins: 2, losses: 1 },
			brought: { games: 0, winPct: null },
			attendancePct: 0,
		});
		expect(row('gholdengo')).toMatchObject({ vs: { games: 1 }, brought: { games: 1 } });
		expect(matchups.table[0]?.mon.speciesId).toBe('incineroar');
	});

	// Regression: Delphox came only in the games of these sets that were lost, so the record when it
	// was brought (0–3) said nothing about the sets against it, two of three won.
	it('rates a Pokémon by the games and sets it was in, not just the games it was brought', () => {
		const delphoxSix = ['delphox', 'incineroar', 'kommoo', 'sinistcha', 'raichu', 'kingambit'];
		const set = (matchId: string, matchResult: 'WIN' | 'LOSS', results: Array<'WIN' | 'LOSS'>) =>
			results.map((result, index) =>
				teamGame(result, [], index === 1 || matchResult === 'LOSS' ? ['delphox'] : ['raichu'], {
					six: delphoxSix,
					matchId,
					matchResult,
					playedAt: `2026-11-01T1${index}:00:00Z`,
				})
			);
		const games = [
			// Brought only in the lost game 2.
			...set('franxx', 'WIN', ['WIN', 'LOSS', 'WIN']),
			// Never brought.
			...set('garchomp', 'WIN', ['WIN', 'WIN']).map((game) => ({
				...game,
				opponentPicks: game.opponentPicks.filter((pick) => pick.speciesId !== 'delphox'),
			})),
			// Brought in both lost games.
			...set('ebnilla', 'LOSS', ['LOSS', 'LOSS']),
		];

		const delphox = computeMatchups(games, monLookup).table.find(
			(row) => row.mon.speciesId === 'delphox'
		);
		expect(delphox).toMatchObject({
			vs: { games: 7, wins: 4, losses: 3 },
			matches: { games: 3, wins: 2, losses: 1 },
			brought: { games: 3, wins: 0, losses: 3, winPct: 0 },
		});
		expect(delphox?.vs.winPct).toBeCloseTo(400 / 7);
	});

	it(`ranks only Pokémon seen in at least ${MIN_ENCOUNTERS} games`, () => {
		const games = (result: 'WIN' | 'LOSS', six: string[], brought: string[]) =>
			Array.from({ length: 3 }, () => teamGame(result, [], brought, { six }));
		const matchups = computeMatchups(
			[
				...games('WIN', ['kingambit', 'pelipper'], ['kingambit']),
				...games('LOSS', ['sneasler', 'pelipper'], ['sneasler']),
				teamGame('LOSS', [], [], { six: ['gholdengo'] }),
			],
			monLookup
		);
		const ids = (rows: typeof matchups.best) => rows.map((row) => row.mon.speciesId);

		expect(ids(matchups.best)).toEqual(['kingambit', 'pelipper', 'sneasler']);
		expect(ids(matchups.worst)).toEqual(['sneasler', 'pelipper', 'kingambit']);
		expect(matchups.worst[1]?.vs).toMatchObject({ games: 6, wins: 3, losses: 3, winPct: 50 });
		expect(ids(matchups.lowestAttendance)[0]).toBe('pelipper');
		expect(ids(matchups.highestAttendance)[0]).toBe('kingambit');
	});
});
