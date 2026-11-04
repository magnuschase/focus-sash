import { describe, expect, it } from 'vitest';
import details from './__fixtures__/details.json';
import pairings from './__fixtures__/pairings.json';
import { isLimitlessTournamentFinished } from './isLimitlessTournamentFinished';
import { LimitlessDetailsSchema } from './limitlessDetails.schema';
import { LimitlessPairingsSchema, type LimitlessPairing } from './limitlessPairing.schema';

const { phases } = LimitlessDetailsSchema.parse(details);
const final: LimitlessPairing = {
	round: 7,
	phase: 2,
	table: null,
	match: 'T2-1',
	player1: 'player3',
	player2: 'player11',
	winner: 'player3',
	games: {},
};
const swiss = (round: number, winner: string | null): LimitlessPairing => ({
	round,
	phase: 1,
	table: 1,
	match: null,
	player1: 'a',
	player2: 'b',
	winner,
	games: {},
});

describe('isLimitlessTournamentFinished', () => {
	it('is finished once the final of the top cut is decided', () => {
		const recorded = LimitlessPairingsSchema.parse(pairings);
		expect(isLimitlessTournamentFinished(phases, recorded)).toBe(false);
		expect(isLimitlessTournamentFinished(phases, [...recorded, final])).toBe(true);
		expect(isLimitlessTournamentFinished(phases, [...recorded, { ...final, winner: null }])).toBe(
			false
		);
	});

	it('is finished for Swiss only once every match of the last round is decided', () => {
		const swissOnly = [{ phase: 1, type: 'SWISS', rounds: 2, mode: 'BO3' }];
		expect(isLimitlessTournamentFinished(swissOnly, [swiss(1, 'a')])).toBe(false);
		expect(isLimitlessTournamentFinished(swissOnly, [swiss(1, 'a'), swiss(2, null)])).toBe(false);
		expect(isLimitlessTournamentFinished(swissOnly, [swiss(1, 'a'), swiss(2, 'b')])).toBe(true);
	});

	it('is not finished before its last phase starts, or without phases', () => {
		expect(isLimitlessTournamentFinished(phases, [swiss(6, 'a')])).toBe(false);
		expect(isLimitlessTournamentFinished([], [swiss(1, 'a')])).toBe(false);
	});
});
