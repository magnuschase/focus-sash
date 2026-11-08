'use client';

import {
	SETS,
	createField,
	fieldForAbilities,
	getSetOptions,
	pokemonFromSet,
	type ICalcField,
	type ICalcPokemon,
} from '@focus-sash/calc';
import type { Team, TeamMember } from '@focus-sash/contracts';
import { useActiveTeam } from '@focus-sash/hooks';
import { useState } from 'react';
import { teamMemberToPokemon } from '@/lib/calc/teamMemberToPokemon';
import type { ISelectedMove } from './ResultsPanel';

type SideIndex = 0 | 1;

interface ICalcSide {
	pokemon: ICalcPokemon;
	selection: string;
}

interface ICalculatorState {
	sides: [ICalcSide, ICalcSide];
	field: ICalcField;
	locked: ISelectedMove | null;
}

const FIRST_SPECIES = 'Aegislash';
const SET_OPTIONS = getSetOptions();

const sideFromOption = (value: string): ICalcSide => {
	const option = SET_OPTIONS.find((candidate) => candidate.value === value);
	if (!option) {
		throw new Error(`Unknown set: ${value}`);
	}
	return {
		pokemon: pokemonFromSet(option.species, SETS[option.species]?.[option.setName] ?? null),
		selection: value,
	};
};

const firstSide = () => {
	const first = SET_OPTIONS.find((option) => option.species === FIRST_SPECIES) ?? SET_OPTIONS[0];
	return sideFromOption(first?.value ?? '');
};

/** A side changes: the field follows its ability, and a move locked on that side lets go. */
const withSide = (
	state: ICalculatorState,
	index: SideIndex,
	next: ICalcSide,
	resetsMove: boolean
): ICalculatorState => {
	const sides = state.sides.map((side, sideIndex) =>
		sideIndex === index ? next : side
	) as ICalculatorState['sides'];
	const before = state.sides[index].pokemon;
	const followsField =
		resetsMove ||
		before.ability !== next.pokemon.ability ||
		before.abilityOn !== next.pokemon.abilityOn;
	return {
		sides,
		field: followsField
			? fieldForAbilities(
					state.field,
					index,
					[sides[0].pokemon.ability, sides[1].pokemon.ability],
					next.pokemon.abilityOn
				)
			: state.field,
		locked: resetsMove && state.locked?.side === index ? null : state.locked,
	};
};

const teamValue = (member: TeamMember) => `team:${member.slot}`;

const sideOfMember = (member: TeamMember): ICalcSide | null => {
	const pokemon = teamMemberToPokemon(member);
	return pokemon && { pokemon, selection: teamValue(member) };
};

const firstKnownMember = (team: Team) =>
	team.members.map(sideOfMember).find((side) => side !== null) ?? null;

/** What is on the calculator, starting from the active team. */
export const useCalculator = () => {
	const { data: team } = useActiveTeam();
	const [state, setState] = useState<ICalculatorState>(() => ({
		sides: [firstSide(), firstSide()],
		field: createField(),
		locked: null,
	}));
	const [prefilled, setPrefilled] = useState(false);

	if (team && !prefilled) {
		setPrefilled(true);
		const first = firstKnownMember(team);
		if (first) {
			setState((current) => withSide(current, 0, first, true));
		}
	}

	return {
		team,
		state,
		setPokemon: (index: SideIndex, pokemon: ICalcPokemon) =>
			setState((current) => withSide(current, index, { ...current.sides[index], pokemon }, false)),
		pickSet: (index: SideIndex, value: string) => {
			const member = value.startsWith('team:')
				? team?.members.find((candidate) => teamValue(candidate) === value)
				: undefined;
			const next = member ? sideOfMember(member) : sideFromOption(value);
			if (next) {
				setState((current) => withSide(current, index, next, true));
			}
		},
		pickMember: (index: SideIndex, member: TeamMember) => {
			const next = sideOfMember(member);
			if (next) {
				setState((current) => withSide(current, index, next, true));
			}
		},
		setField: (field: ICalcField) => setState((current) => ({ ...current, field })),
		toggleLocked: (move: ISelectedMove) =>
			setState((current) => ({
				...current,
				locked:
					current.locked?.side === move.side && current.locked.index === move.index ? null : move,
			})),
	};
};
