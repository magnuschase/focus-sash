import type { IEngineDamage } from '../engine/engine';
import { calcMinMaxDamage, getKOChanceText, userHPResultText } from '../engine/engine';
import type { IMoveResult } from '../model/MoveResult.interface';
import type { IEngineMove } from './IEngineMove.interface';
import type { IEnginePokemon } from './IEnginePokemon.interface';

const ORDINALS = ['st', 'nd', 'rd'];

const ordinal = (index: number) => ORDINALS[index] ?? 'th';

/** Every roll; a multi-hit move whose hits differ lists them hit by hit. */
const rollsTextOf = ({ damage }: IEngineDamage, hits: number) => {
	if (!Array.isArray(damage[0])) {
		return `(${(damage as number[]).join(', ')})`;
	}
	const perHit = damage as number[][];
	const firstTwoMatch = !perHit[1] || JSON.stringify(perHit[0]) === JSON.stringify(perHit[1]);
	if (firstTwoMatch && perHit.length <= 2) {
		return `(${perHit[0]?.join(', ') ?? ''})`;
	}
	const parts = perHit.flatMap((rolls, index) => {
		if (firstTwoMatch && index === 1) {
			return [];
		}
		const place = firstTwoMatch && index === 0 ? 'st, 2nd' : ordinal(index);
		const onwards = index === perHit.length - 1 && perHit.length < hits ? ' onwards' : '';
		return [`${index + 1}${place} hit${onwards}: ${rolls.join(', ')}`];
	});
	return `(${parts.join('; ')})`;
};

const koTextOf = (
	result: IEngineDamage,
	move: IEngineMove,
	target: IEnginePokemon,
	user: IEnginePokemon,
	side: unknown
) => {
	if (move.bp === 0 && move.category !== 'Status') {
		return '';
	}
	return move.isOHKO
		? 'OHKO if it hits'
		: getKOChanceText(
				result.damage,
				move,
				target,
				side,
				user.ability === 'Bad Dreams',
				user.item === ''
			);
};

/** The texts the page showed for one move. */
export const toMoveResult = (
	result: IEngineDamage,
	move: IEngineMove,
	user: IEnginePokemon,
	target: IEnginePokemon,
	side: { isLeechSeed: boolean }
): IMoveResult => {
	const [minDamage, maxDamage] = calcMinMaxDamage(result.damage, move.hits);
	const minPercent = Math.floor((minDamage * 1000) / target.maxHP) / 10;
	const maxPercent = Math.floor((maxDamage * 1000) / target.maxHP) / 10;
	const damageText =
		minPercent === maxPercent
			? `${minDamage} (${maxPercent}%)`
			: `${minDamage}-${maxDamage} (${minPercent} - ${maxPercent}%)`;
	const description = result.description as string;
	return {
		moveName: move.name,
		percentText: `${minPercent} - ${maxPercent}%${userHPResultText(move, user, target, minDamage, maxDamage, side.isLeechSeed)}`,
		maxPercent,
		summary: `${description}: ${damageText} -- ${koTextOf(result, move, target, user, side)}`,
		rollsText: rollsTextOf(result, move.hits),
		minDamage,
		maxDamage,
	};
};
