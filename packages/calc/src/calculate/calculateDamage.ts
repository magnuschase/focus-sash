import { CALCULATE_ALL_MOVES_SV, setCheckedIds } from '../engine/engine';
import type { ICalcField } from '../model/CalcField.interface';
import type { ICalcPokemon } from '../model/CalcPokemon.interface';
import type { ICalcResult } from '../model/CalcResult.interface';
import type { IEnginePokemon } from './IEnginePokemon.interface';
import { toEngineField } from './toEngineField';
import { toEnginePokemon } from './toEnginePokemon';
import { toMoveResult } from './toMoveResult';

const MOVE_SLOTS = [0, 1, 2, 3];

/** Every move of both Pokémon against the other, as the page's calculate() did. */
export const calculateDamage = (
	left: ICalcPokemon,
	right: ICalcPokemon,
	field: ICalcField
): ICalcResult => {
	setCheckedIds([
		...(field.fairyAura ? ['fairy-aura'] : []),
		...(field.darkAura ? ['dark-aura'] : []),
		...(field.auraBreak ? ['aura-break'] : []),
		...(field.sides[0].commander ? ['tatsuL'] : []),
		...(field.sides[1].commander ? ['tatsuR'] : []),
	]);
	const p1 = toEnginePokemon(left);
	const p2 = toEnginePokemon(right);
	const engineField = toEngineField(field);
	const results = CALCULATE_ALL_MOVES_SV(p1, p2, engineField);

	const movesOf = (
		user: IEnginePokemon,
		target: IEnginePokemon,
		sideIndex: 0 | 1,
		opposite: number
	) =>
		MOVE_SLOTS.flatMap((slot) => {
			const result = results[sideIndex][slot];
			const move = user.moves[slot];
			return result && move
				? [toMoveResult(result, move, user, target, engineField.getSide(opposite))]
				: [];
		});
	const moves: ICalcResult['moves'] = [movesOf(p1, p2, 0, 1), movesOf(p2, p1, 1, 0)];

	let best: ICalcResult['best'] = { side: 0, index: 0 };
	let highest = -1;
	MOVE_SLOTS.forEach((index) => {
		([0, 1] as const).forEach((side) => {
			const maxPercent = moves[side][index]?.maxPercent ?? -1;
			if (maxPercent > highest) {
				highest = maxPercent;
				best = { side, index };
			}
		});
	});

	return { moves, best, speeds: [p1.stats.sp ?? 0, p2.stats.sp ?? 0] };
};
