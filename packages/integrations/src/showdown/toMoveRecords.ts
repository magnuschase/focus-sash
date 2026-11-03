import type { IMoveRecord } from './MoveRecord.interface';
import type { ShowdownMoves } from './moves.schema';

/** Fan-made moves and those of other games' gimmicks, which never come up in Champions. */
const EXCLUDED_NONSTANDARD = new Set(['CAP', 'Custom', 'Gmax', 'LGPE']);

/**
 * Maps Showdown's moves to move records, leaving out Z-moves and Max moves. Keeps "Past" moves:
 * Pokémon Champions brings some back.
 */
export const toMoveRecords = (moves: ShowdownMoves): IMoveRecord[] =>
	Object.entries(moves).flatMap(([id, move]) => {
		if (move.isZ || move.isMax) {
			return [];
		}
		if (move.isNonstandard && EXCLUDED_NONSTANDARD.has(move.isNonstandard)) {
			return [];
		}
		return [
			{
				id,
				num: move.num ?? 0,
				name: move.name,
				type: move.type,
				category: move.category,
				isNonstandard: move.isNonstandard ?? null,
			},
		];
	});
