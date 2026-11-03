import { describe, expect, it } from 'vitest';
import { computeMatchups, MIN_ENCOUNTERS } from './computeMatchups';
import { monLookup, teamGame } from './teamGame.fixture';

const SIX = ['incineroar', 'kingambit', 'sneasler', 'amoonguss', 'basculegion', 'pelipper'];

describe('computeMatchups', () => {
	it('counts presence in the six, how often it was brought and the win rate against it', () => {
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
		expect(row('incineroar')).toMatchObject({ present: 4, faced: 3, wins: 1, losses: 2 });
		expect(row('incineroar')?.attendancePct).toBe(75);
		expect(row('pelipper')).toMatchObject({ present: 3, faced: 0, winPct: null, attendancePct: 0 });
		expect(row('gholdengo')).toMatchObject({ present: 1, faced: 1 });
		expect(matchups.table[0]?.mon.speciesId).toBe('incineroar');
	});

	it(`ranks only Pokémon met at least ${MIN_ENCOUNTERS} times`, () => {
		const matchups = computeMatchups(
			[
				...Array.from({ length: 3 }, () => teamGame('WIN', [], ['kingambit'], { six: SIX })),
				teamGame('LOSS', [], ['sneasler'], { six: SIX }),
			],
			monLookup
		);

		expect(matchups.best.map((row) => row.mon.speciesId)).toEqual(['kingambit']);
		expect(matchups.worst.map((row) => row.mon.speciesId)).toEqual(['kingambit']);
		expect(matchups.lowestAttendance[0]?.attendancePct).toBe(0);
		expect(matchups.highestAttendance[0]?.mon.speciesId).toBe('kingambit');
	});
});
