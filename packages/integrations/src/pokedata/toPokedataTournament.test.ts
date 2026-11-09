import { describe, expect, it } from 'vitest';
import { PokedataRosterSchema } from './pokedataRoster.schema';
import { PokedataStandingsSchema } from './pokedataStandings.schema';
import { toPokedataTournament } from './toPokedataTournament';

const member = (name: string, item: string) => [
	'1',
	'000',
	'Adamant',
	null,
	'Intimidate',
	name,
	item,
	['Protect', 'Fake Out'],
];

const standings = PokedataStandingsSchema.parse({
	rk9id: 'XX000',
	tournament: {
		title: '2027 Test Regional',
		date: 'October 31-November 1, 2026',
		day1: 2,
		day2: 1,
		top: 8,
	},
	homonyms: {},
	standings: {
		division: 'Masters',
		players: [
			{
				n: 'Ana Lima',
				c: 'BR',
				s: [4, 1, 0],
				p: 12,
				d: null,
				i: 7,
				w1: [1],
				r: [
					[3, 3, 10],
					[-1, 3, null],
					[9, 0, 4],
					[3, 3, 1],
					[9, 3, 1],
					[12, 3, 2],
				],
			},
			{
				n: 'Ben Stone',
				c: 'US',
				s: [1, 2, 0],
				d: 2,
				i: 3,
				r: [
					[7, 0, 10],
					[9, 1, 8],
				],
			},
			{ n: 'Cleo Fox', c: 'PL', s: [2, 1, 0], d: 1, i: 9, r: [[null, 0, null]] },
			{ n: 'Dan Roe', c: null, s: [0, 1, 0], i: 12, r: [] },
		],
	},
});

const roster = PokedataRosterSchema.parse([
	{ n: 'Ana Lima', c: 'BR', d: 'M', t: 'Ana', tl: [member('Rotom [Wash Rotom]', 'Sitrus Berry')] },
	{ n: 'Ben Stone', c: 'US', d: 'M', tl: [member('Kommo-o', 'Life Orb')] },
	{ n: 'Cleo Fox', c: 'PL', d: 'S', tl: [member('Garchomp', 'Life Orb')] },
	{ n: 'Dan Roe', c: null, d: 'M', tl: 'unreadable' },
]);

describe('toPokedataTournament', () => {
	const tournament = toPokedataTournament(standings, roster);

	it('reads the event, with places from its order in the table', () => {
		expect(tournament).toMatchObject({
			name: '2027 Test Regional',
			startsAt: new Date('2026-10-31T12:00:00Z'),
			endsAt: new Date('2026-11-01T12:00:00Z'),
		});
		expect(
			tournament.standings.map(({ player, name, placing }) => [player, name, placing])
		).toEqual([
			['Ana Lima [BR]', 'Ana Lima', 1],
			['Ben Stone [US]', 'Ben Stone', 2],
			['Cleo Fox [PL]', 'Cleo Fox', 3],
			['Dan Roe', 'Dan Roe', 4],
		]);
		expect(tournament.standings[0]?.record).toEqual({ wins: 4, losses: 1, ties: 0 });
	});

	it('gives each player the team sheet of their division, with our species ids', () => {
		expect(tournament.standings[0]?.decklist).toEqual([
			{
				id: 'rotomwash',
				name: 'Rotom [Wash Rotom]',
				item: 'Sitrus Berry',
				ability: 'Intimidate',
				attacks: ['Protect', 'Fake Out'],
				nature: 'Adamant',
			},
		]);
		// Registered in another division, and a sheet that could not be read.
		expect(tournament.standings[2]?.decklist).toBeNull();
		expect(tournament.standings[3]?.decklist).toBeNull();
	});

	it('does not take being cut after day 1 for a drop', () => {
		expect(tournament.standings[1]?.drop).toBeNull();
		expect(tournament.standings[2]?.drop).toBe(1);
	});

	it('labels rounds, leaving out byes and losses without an opponent', () => {
		expect(
			tournament.rounds
				.get('ana lima [br]')
				?.map(({ key, label, opponent, result, games, bestOf }) => [
					key,
					label,
					opponent,
					result,
					games,
					bestOf,
				])
		).toEqual([
			['1', 'Swiss R1', 'Ben Stone [US]', 'WIN', ['WIN'], 1],
			['3', 'Swiss R3', 'Cleo Fox [PL]', 'LOSS', ['LOSS'], 1],
			['4', 'Top 8', 'Ben Stone [US]', 'WIN', ['WIN'], 1],
			['5', 'Top 4', 'Cleo Fox [PL]', 'WIN', ['WIN'], 1],
			['6', 'Finals', 'Dan Roe', 'WIN', ['WIN'], 1],
		]);
		expect(tournament.rounds.get('ben stone [us]')?.map(({ result }) => result)).toEqual([
			'LOSS',
			'TIE',
		]);
		expect(tournament.rounds.get('cleo fox [pl]')).toEqual([]);
	});

	it('leaves a round still being played out', () => {
		const running = PokedataStandingsSchema.parse({
			tournament: { title: 'Live', date: 'November 7, 2026', day1: 2 },
			standings: {
				players: [
					{ n: 'A', s: [0, 0, 0], i: 1, r: [[2, null, 5]] },
					{ n: 'B', s: [0, 0, 0], i: 2, r: [[1, null, 5]] },
				],
			},
		});
		expect(toPokedataTournament(running, []).rounds.get('a')).toEqual([]);
	});

	it('numbers rounds plainly without the length of the Swiss', () => {
		const unknown = PokedataStandingsSchema.parse({
			tournament: { title: 'Cup', date: 'November 7, 2026' },
			standings: {
				players: [
					{ n: 'A', s: [1, 0, 0], i: 1, r: [[2, 3, 1]] },
					{ n: 'B', s: [0, 1, 0], i: 2, r: [[1, 0, 1]] },
				],
			},
		});
		expect(toPokedataTournament(unknown, []).rounds.get('a')?.[0]?.label).toBe('Round 1');
	});
});
