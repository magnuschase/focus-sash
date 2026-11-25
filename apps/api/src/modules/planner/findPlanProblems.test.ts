import type { SavePlannedOpponent } from '@focus-sash/contracts';
import { describe, expect, it } from 'vitest';
import { findPlanProblems, type IPlanContext } from './findPlanProblems';

const TEAM = ['charizard', 'venusaur', 'garchomp', 'pelipper', 'urshifurapidstrike', 'kingambit'];
const SIX = ['incineroar', 'sneasler', 'kingambit', 'amoonguss', 'basculegion', 'gholdengo'];
const BASE: Record<string, string> = {
	charizardmegay: 'charizard',
	urshifurapidstrike: 'urshifu',
	rotomwash: 'rotom',
	rotomheat: 'rotom',
};
const context: IPlanContext = {
	teamSpecies: TEAM,
	baseOf: (speciesId) => BASE[speciesId] ?? speciesId,
	nameOf: (speciesId) => speciesId.charAt(0).toUpperCase() + speciesId.slice(1),
};

const opponent = (
	plans: Array<[string[], string[]]>,
	six = SIX
): Pick<SavePlannedOpponent, 'opponentTeam' | 'plans'> => ({
	opponentTeam: six.map((speciesId) => ({
		speciesId,
		item: null,
		ability: null,
		nature: null,
		evs: null,
		moves: [],
	})),
	plans: plans.map(([leads, back]) => ({ leads, back, notes: '', links: [] })),
});
const fields = (problems: ReturnType<typeof findPlanProblems>) => problems.map((p) => p.field);

describe('findPlanProblems (business rule 8)', () => {
	it('accepts plans from the six, a form counting as its Pokémon, with or without the back', () => {
		expect(
			findPlanProblems(
				opponent([
					[
						['charizard', 'urshifu'],
						['garchomp', 'pelipper'],
					],
					[['venusaur', 'kingambit'], []],
				]),
				context
			)
		).toEqual([]);
	});

	it('refuses a Pokémon twice in a plan, among the leads or between leads and back', () => {
		const problems = findPlanProblems(
			opponent([
				[
					['charizard', 'garchomp'],
					['charizardmegay', 'pelipper'],
				],
			]),
			context
		);
		expect(fields(problems)).toEqual(['plans.0.back.0']);
		expect(problems[0]?.message).toBe('Charizardmegay is in the plan twice');
	});

	it('refuses Pokémon that are not on the team', () => {
		const problems = findPlanProblems(
			opponent([
				[
					['charizard', 'incineroar'],
					['garchomp', 'amoonguss'],
				],
			]),
			context
		);
		expect(fields(problems)).toEqual(['plans.0.leads.1', 'plans.0.back.1']);
		expect(problems.map((p) => p.message)).toEqual([
			'Incineroar is not on your team',
			'Amoonguss is not on your team',
		]);
	});

	it('refuses an opponent team with a Pokémon twice, two forms of one counting as twice', () => {
		const problems = findPlanProblems(
			opponent([], ['rotomwash', 'incineroar', 'rotomheat', 'sneasler']),
			context
		);
		expect(fields(problems)).toEqual(['opponentTeam.2']);
		expect(problems[0]?.message).toBe('Rotomheat is in the opponent team twice');
	});
});
