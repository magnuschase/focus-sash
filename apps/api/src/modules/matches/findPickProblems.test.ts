import type { GameInput, MatchNotes } from '@focus-sash/contracts';
import { describe, expect, it } from 'vitest';
import { findPickProblems, type IPickContext } from './findPickProblems';

const TEAM = ['charizard', 'venusaur', 'garchomp', 'pelipper', 'urshifurapidstrike', 'kingambit'];
const SIX = ['incineroar', 'sneasler', 'kingambit', 'amoonguss', 'basculegion', 'gholdengo'];
const BASE: Record<string, string> = {
	charizardmegay: 'charizard',
	urshifurapidstrike: 'urshifu',
	gholdengo: 'gholdengo',
};
const context: IPickContext = {
	teamSpecies: TEAM,
	baseOf: (speciesId) => BASE[speciesId] ?? speciesId,
	nameOf: (speciesId) => speciesId.charAt(0).toUpperCase() + speciesId.slice(1),
};

const picks = (...ids: string[]) =>
	ids.map((id) => ({
		speciesId: id.replace('*', ''),
		megaEvolved: id.endsWith('*'),
		megaTurn: null,
	}));
const game = (self: string[], opponent: string[] = []): GameInput => ({
	result: 'WIN',
	notes: '',
	picks: picks(...self),
	opponentPicks: picks(...opponent),
	videoUrl: null,
});
const notes = (games: GameInput[], six = SIX): Pick<MatchNotes, 'games' | 'opponentTeam'> => ({
	games,
	opponentTeam: six.map((speciesId) => ({
		speciesId,
		item: null,
		ability: null,
		nature: null,
		evs: null,
		moves: [],
	})),
});
const fields = (problems: ReturnType<typeof findPickProblems>) => problems.map((p) => p.field);

describe('findPickProblems', () => {
	it('accepts two leads and two in the back from each six, a form or a mega counting as its Pokémon', () => {
		const problems = findPickProblems(
			notes([
				game(['charizardmegay*', 'urshifu', 'garchomp', 'pelipper'], ['incineroar', 'sneasler']),
				// Nothing noted for a game is fine too.
				game([]),
			]),
			context
		);
		expect(problems).toEqual([]);
	});

	it('wants both leads and no Pokémon twice', () => {
		const problems = findPickProblems(
			notes([game(['garchomp']), game(['garchomp', 'garchomp'])]),
			context
		);
		expect(problems.map((p) => [p.field, p.message])).toEqual([
			['games.0.picks', 'Note both leads'],
			['games.1.picks.1', 'Garchomp is picked twice'],
		]);
	});

	it("keeps the user's picks to the team and the opponent's to their six", () => {
		const problems = findPickProblems(
			notes([game(['garchomp', 'amoonguss'], ['incineroar', 'pelipper'])]),
			context
		);
		expect(problems.map((p) => p.message)).toEqual([
			'Amoonguss is not on your team',
			'Pelipper is not in their six',
		]);
		// Without their six noted, any opponent Pokémon goes.
		expect(findPickProblems(notes([game([], ['pelipper', 'rillaboom'])], []), context)).toEqual([]);
	});

	it('allows one mega evolution per side and a mega turn only with one', () => {
		const megaTwice = game(['charizard*', 'garchomp*']);
		const turnWithoutMega = game(['charizard', 'garchomp']);
		turnWithoutMega.picks[0] = { speciesId: 'charizard', megaEvolved: false, megaTurn: 2 };
		expect(fields(findPickProblems(notes([megaTwice, turnWithoutMega]), context))).toEqual([
			'games.0.picks',
			'games.1.picks.0',
		]);
	});

	it('refuses a Pokémon twice in their six', () => {
		const problems = findPickProblems(
			notes([game([])], [...SIX.slice(0, 5), 'incineroar']),
			context
		);
		expect(problems).toEqual([
			{ location: 'body', field: 'opponentTeam.5', message: 'Incineroar is in their six twice' },
		]);
	});
});
