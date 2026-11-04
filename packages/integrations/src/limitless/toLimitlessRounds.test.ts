import { describe, expect, it } from 'vitest';
import details from './__fixtures__/details.json';
import pairings from './__fixtures__/pairings.json';
import { LimitlessDetailsSchema } from './limitlessDetails.schema';
import { LimitlessPairingsSchema } from './limitlessPairing.schema';
import { toLimitlessRounds } from './toLimitlessRounds';

const { phases } = LimitlessDetailsSchema.parse(details);
const recorded = LimitlessPairingsSchema.parse(pairings);

describe('toLimitlessRounds', () => {
	it("lists a player's Swiss rounds and top cut in order, with each game from their side", () => {
		const rounds = toLimitlessRounds(recorded, 'Player1', phases);
		expect(rounds.map((round) => [round.key, round.label, round.opponent, round.result])).toEqual([
			['1', 'Swiss R1', 'player6', 'WIN'],
			['2', 'Swiss R2', 'player7', 'WIN'],
			['3', 'Swiss R3', 'player8', 'WIN'],
			['4', 'Swiss R4', 'player9', 'WIN'],
			['5', 'Swiss R5', 'player10', 'LOSS'],
			['6', 'Swiss R6', 'player2', 'WIN'],
			['7:T8-3', 'Top 8', 'player2', 'WIN'],
			['7:T4-2', 'Top 4', 'player3', 'LOSS'],
		]);
		expect(rounds[2]).toMatchObject({ bestOf: 3, games: ['LOSS', 'WIN', 'WIN'] });
		expect(rounds[7]).toMatchObject({ bestOf: 3, games: ['LOSS', 'LOSS'] });
	});

	it('leaves out byes and automatic losses without an opponent', () => {
		// player5 had a bye in round 1, player4 lost rounds 1 and 2 for tardiness.
		const roundsOf = (player: string) =>
			toLimitlessRounds(recorded, player, phases).map((round) => round.round);
		expect(roundsOf('player5')).not.toContain(1);
		expect(roundsOf('player4')).not.toContain(1);
		expect(roundsOf('player4')).not.toContain(2);
	});

	it('leaves out rounds still being played, and reads ties, double losses and missing scores', () => {
		const live = LimitlessPairingsSchema.parse([
			{ round: 1, phase: 1, player1: 'a', player2: 'b', winner: 0, games: [] },
			{ round: 2, phase: 1, player1: 'c', player2: 'a', winner: -1, games: {} },
			{ round: 3, phase: 1, player1: 'a', player2: 'd', winner: 'a', games: [] },
			{ round: 4, phase: 1, player1: 'e', player2: 'a', games: { 1: { winner: 'a' } } },
			// Their opponent conceded after game 1.
			{
				round: 5,
				phase: 1,
				player1: 'a',
				player2: 'f',
				winner: 'a',
				games: { 1: { winner: 'a' } },
			},
		]);
		expect(
			toLimitlessRounds(live, 'a', phases).map((round) => [
				round.label,
				round.result,
				round.bestOf,
				round.games,
			])
		).toEqual([
			['Swiss R1', 'TIE', 1, ['TIE']],
			['Swiss R2', 'LOSS', 1, ['LOSS']],
			['Swiss R3', 'WIN', 1, ['WIN']],
			['Swiss R5', 'WIN', 1, ['WIN']],
		]);
	});
});
