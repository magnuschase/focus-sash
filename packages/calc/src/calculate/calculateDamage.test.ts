import { describe, expect, it } from 'vitest';
import golden from '../../fixtures/golden.json';
import { POKEDEX } from '../dex/POKEDEX';
import { SETS } from '../dex/SETS';
import { createField } from '../field/createField';
import type { ICalcField } from '../model/CalcField.interface';
import type { CalcMove } from '../model/CalcMoves.type';
import type { ICalcPokemon } from '../model/CalcPokemon.interface';
import type { ICalcSet } from '../model/CalcSet.interface';
import { getSetOptions } from '../pokemon/getSetOptions';
import { pokemonFromSet } from '../pokemon/pokemonFromSet';
import { withForme } from '../pokemon/withForme';
import { calculateDamage } from './calculateDamage';

/** A side as it was recorded: its sample set by name, and the set as the sample sets had it then. */
interface IGoldenPokemon {
	species: string;
	setName: string;
	set: ICalcSet;
	boosts: ICalcPokemon['boosts'];
	status: string;
	crit: boolean;
	currentHp: number;
}

const build = (input: IGoldenPokemon): ICalcPokemon => {
	const pokemon = pokemonFromSet(input.species, input.set);
	return {
		...pokemon,
		boosts: input.boosts,
		status: input.status,
		currentHp: input.currentHp,
		moves: (input.crit
			? pokemon.moves.map((move) => ({ ...move, isCrit: true }))
			: pokemon.moves) as CalcMove,
	};
};

const FAIRY_AURA = 'Fairy Aura';

const auraFlags = (left: ICalcPokemon, right: ICalcPokemon) => ({
	fairyAura: [left.ability, right.ability].includes(FAIRY_AURA),
	darkAura: [left.ability, right.ability].includes('Dark Aura'),
	auraBreak: [left.ability, right.ability].includes('Aura Break'),
	neutralizingGas: [left.ability, right.ability].includes('Neutralizing Gas'),
});

describe('calculateDamage', () => {
	// Answers recorded from the original calculator's page, set for set and field for field.
	it.each(
		golden.map(
			(scenario) => [`${scenario.left.species} vs ${scenario.right.species}`, scenario] as const
		)
	)('matches the original calculator: %s', (_, scenario) => {
		const left = build(scenario.left);
		const right = build(scenario.right);
		const blank = createField();
		const field = {
			...blank,
			...scenario.field,
			...auraFlags(left, right),
			sides: scenario.field.sides.map((side) => ({ ...blank.sides[0], ...side })),
		} as ICalcField;

		const result = calculateDamage(left, right, field);

		expect(result.speeds).toEqual(scenario.expected.speeds);
		const answers = (side: 0 | 1) =>
			result.moves[side].map(({ percentText, summary, rollsText }) => ({
				percentText,
				summary,
				rollsText,
			}));
		expect(answers(0)).toEqual(scenario.expected.left);
		expect(answers(1)).toEqual(scenario.expected.right);
	});

	// One test for each species: all of them in a single test take longer than a test may on a busy machine.
	it.each([...new Set(getSetOptions().map(({ species }) => species))])(
		'calculates every set and forme, blank ones included: %s',
		(species) => {
			const target = pokemonFromSet('Garchomp', null);
			const field = createField();

			getSetOptions()
				.filter((option) => option.species === species)
				.forEach(({ setName }) => {
					const pokemon = pokemonFromSet(species, SETS[species]?.[setName] ?? null);
					(POKEDEX[species]?.formes ?? [species]).forEach((forme) => {
						const inForme = forme === species ? pokemon : withForme(pokemon, forme);
						expect(() => calculateDamage(inForme, target, field)).not.toThrow();
						expect(() => calculateDamage(target, inForme, field)).not.toThrow();
					});
				});
		}
	);

	it('picks the strongest move to show first', () => {
		const left = pokemonFromSet('Garchomp', { moves: ['Earthquake', 'Protect'] });
		const right = pokemonFromSet('Incineroar', { moves: ['Protect'] });

		expect(calculateDamage(left, right, createField()).best).toEqual({ side: 0, index: 0 });
	});

	it('counts Tailwind in the final Speed', () => {
		const pokemon = pokemonFromSet('Garchomp', null);
		const field = createField();
		field.sides[0].tailwind = true;

		const [left, right] = calculateDamage(pokemon, pokemon, field).speeds;

		expect(left).toBe(right * 2);
	});

	it('keeps the Flash Fire boost of a mega that lost the ability', () => {
		const heatran = pokemonFromSet('Heatran', { item: 'Heatranite', moves: ['Heat Wave'] });
		const target = pokemonFromSet('Garchomp', null);
		const field = createField();
		const plain = calculateDamage(heatran, target, field).moves[0][0];
		field.sides[0].flashFireBoost = true;

		const boosted = calculateDamage(heatran, target, field).moves[0][0];

		expect(heatran.ability).toBe('Water Compaction');
		expect(boosted?.maxDamage).toBeGreaterThan(plain?.maxDamage ?? Infinity);
		expect(boosted?.summary).toContain('Flash Fire Boost');
	});

	it('raises every stat of a Pokémon with a Tatsugiri in its mouth', () => {
		const dondozo = pokemonFromSet('Dondozo', { moves: ['Wave Crash'] });
		const target = pokemonFromSet('Garchomp', null);
		const field = createField();
		const plain = calculateDamage(dondozo, target, field);
		field.sides[0].commander = true;

		const commanded = calculateDamage(dondozo, target, field);

		expect(commanded.speeds[0]).toBe(plain.speeds[0] * 2);
		expect(commanded.speeds[1]).toBe(plain.speeds[1]);
		expect(commanded.moves[0][0]?.maxDamage).toBeGreaterThan(
			plain.moves[0][0]?.maxDamage ?? Infinity
		);
	});

	it('does full damage with a spread move to a single target', () => {
		const heatran = pokemonFromSet('Heatran', { moves: ['Heat Wave'] });
		const garchomp = pokemonFromSet('Garchomp', { moves: ['Earthquake'] });
		const maxDamages = (field: ICalcField) =>
			calculateDamage(heatran, garchomp, field).moves.map(([move]) => move?.maxDamage);
		const spread = maxDamages(createField());
		const full = maxDamages({ ...createField(), format: 'Singles' });
		const leftSingle = createField();
		leftSingle.sides[0].singleTarget = true;
		const rightSingle = createField();
		rightSingle.sides[1].singleTarget = true;

		expect(full[0]).toBeGreaterThan(spread[0] ?? Infinity);
		expect(full[1]).toBeGreaterThan(spread[1] ?? Infinity);
		expect(maxDamages(leftSingle)).toEqual([full[0], spread[1]]);
		expect(maxDamages(rightSingle)).toEqual([spread[0], full[1]]);
	});
});
