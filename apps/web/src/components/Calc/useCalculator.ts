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
import type { ParsedPaste, Team } from '@focus-sash/contracts';
import { useActiveTeam } from '@focus-sash/hooks';
import { toast } from '@focus-sash/ui';
import { useEffect, useState } from 'react';
import type { CalcMember } from '@/lib/calc/CalcMember.type';
import { calcMemberValue } from '@/lib/calc/calcMemberValue';
import { MAX_OPPONENT_SLOTS } from '@/lib/calc/MAX_OPPONENT_SLOTS';
import type { IOpponentSlot } from '@/lib/calc/OpponentSlot.interface';
import { opponentSlotsStorage } from '@/lib/calc/opponentSlotsStorage';
import { toSavedPokemon } from '@/lib/calc/toSavedPokemon';
import { teamMemberToPokemon } from '@/lib/calc/teamMemberToPokemon';
import type { ICalculatorMatch } from './CalculatorMatch.interface';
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

const sideOfMember = (member: CalcMember, value: string): ICalcSide | null => {
	const pokemon = teamMemberToPokemon(member);
	return pokemon && { pokemon, selection: value };
};

const firstKnownSide = (members: CalcMember[], source: 'team' | 'opponent') =>
	members
		.map((member, index) => sideOfMember(member, calcMemberValue(source, index)))
		.find((side) => side !== null) ?? null;

/** The member asked for, or the first the calculator knows. */
const startingSide = (members: CalcMember[], source: 'team' | 'opponent', first: number) => {
	const member = members[first];
	return (
		(member && sideOfMember(member, calcMemberValue(source, first))) ??
		firstKnownSide(members, source)
	);
};

const positionOf = (team: Team, speciesId: string | undefined) =>
	Math.max(
		0,
		team.members.findIndex((member) => member.species.id === speciesId)
	);

const initialState = (match: ICalculatorMatch | undefined): ICalculatorState => {
	const blank: ICalculatorState = {
		sides: [firstSide(), firstSide()],
		field: createField(),
		locked: null,
	};
	const left = match?.team
		? startingSide(match.team.members, 'team', positionOf(match.team, match.firstLeftId))
		: null;
	const right = match ? startingSide(match.opponentMembers, 'opponent', match.firstRight) : null;
	const withLeft = left ? withSide(blank, 0, left, true) : blank;
	return right ? withSide(withLeft, 1, right, true) : withLeft;
};

const slotSide = ({ id, pokemon }: IOpponentSlot): ICalcSide => ({
	pokemon,
	selection: calcMemberValue('opponent', id),
});

/** What is on the calculator, starting from a match or else from the active team. */
export const useCalculator = (match?: ICalculatorMatch) => {
	const { data: activeTeam } = useActiveTeam();
	const team = match ? match.team : activeTeam;
	const usesSlots = !match;
	const [state, setState] = useState(() => initialState(match));
	const [slots, setSlots] = useState<IOpponentSlot[]>([]);
	const [prefilled, setPrefilled] = useState(Boolean(match?.team));

	// After mounting: the server has no browser storage to render the same slots from.
	useEffect(() => {
		if (usesSlots) {
			setSlots(opponentSlotsStorage.read());
		}
	}, [usesSlots]);

	if (team && !prefilled) {
		setPrefilled(true);
		const first = startingSide(team.members, 'team', positionOf(team, match?.firstLeftId));
		if (first) {
			setState((current) => withSide(current, 0, first, true));
		}
	}

	const changeSlots = (next: IOpponentSlot[]) => {
		setSlots(next);
		opponentSlotsStorage.write(next);
	};
	const showSlot = (slot: IOpponentSlot) =>
		setState((current) => withSide(current, 1, slotSide(slot), true));
	/** Marks a slot as what the second side now is, without touching the Pokémon. */
	const selectSlot = (id: number) =>
		setState((current) => ({
			...current,
			sides: [
				current.sides[0],
				{ ...current.sides[1], selection: calcMemberValue('opponent', id) },
			],
		}));
	const currentOpponent = () => toSavedPokemon(state.sides[1].pokemon);

	const sideOfValue = (value: string): ICalcSide | null => {
		if (value.startsWith('team:')) {
			const member = team?.members[Number(value.slice('team:'.length))];
			return member ? sideOfMember(member, value) : null;
		}
		if (value.startsWith('opponent:')) {
			const member = match?.opponentMembers[Number(value.slice('opponent:'.length))];
			if (member) {
				return sideOfMember(member, value);
			}
			const slot = slots.find(({ id }) => calcMemberValue('opponent', id) === value);
			return slot ? slotSide(slot) : null;
		}
		return sideFromOption(value);
	};

	return {
		team,
		state,
		setPokemon: (index: SideIndex, pokemon: ICalcPokemon) =>
			setState((current) => withSide(current, index, { ...current.sides[index], pokemon }, false)),
		pickSet: (index: SideIndex, value: string) => {
			const next = sideOfValue(value);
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
		opponentMembers: match?.opponentMembers,
		opponent: usesSlots
			? {
					slots,
					/** A pasted team replaces the slots, and its first Pokémon goes up against the user's. */
					onImport: (paste: ParsedPaste) => {
						const known = paste.members.flatMap((member) => {
							const pokemon = teamMemberToPokemon(member);
							return pokemon ? [pokemon] : [];
						});
						const leftOut = paste.members.filter((member) => teamMemberToPokemon(member) === null);
						if (leftOut.length > 0) {
							toast.warning(
								`Not in Champions: ${leftOut.map((member) => member.species.name).join(', ')}`
							);
						}
						const next = known
							.slice(0, MAX_OPPONENT_SLOTS)
							.map((pokemon, index) => ({ id: index + 1, pokemon }));
						changeSlots(next);
						if (next[0]) {
							showSlot(next[0]);
						}
					},
					onSave: () => {
						if (slots.length < MAX_OPPONENT_SLOTS) {
							const id = Math.max(0, ...slots.map((slot) => slot.id)) + 1;
							changeSlots([...slots, { id, pokemon: currentOpponent() }]);
							selectSlot(id);
						}
					},
					onOverwrite: (id: number) => {
						changeSlots(
							slots.map((slot) => (slot.id === id ? { id, pokemon: currentOpponent() } : slot))
						);
						selectSlot(id);
					},
					onDelete: (id: number) => changeSlots(slots.filter((slot) => slot.id !== id)),
				}
			: undefined,
	};
};
