import { MOVES } from '../dex/MOVES';
import type { CalcMove } from '../model/CalcMoves.type';

/** Hits follow Skill Link and Loaded Dice; a fixed count stays as the user set it otherwise. */
export const withHitsFor = (moves: CalcMove, ability: string, item: string) =>
	moves.map((move) => {
		const range = MOVES[move.name]?.hitRange;
		if (!Array.isArray(range) || range.length !== 2) {
			return move;
		}
		const [low, high] = range as [number, number];
		if (low === 2 && high === 5) {
			const fiveHitHits = item === 'Loaded Dice' ? 4 : 3;
			return { ...move, hits: ability === 'Skill Link' ? 5 : fiveHitHits };
		}
		return high !== 6 && high !== 2 ? { ...move, hits: high } : move;
	}) as CalcMove;
