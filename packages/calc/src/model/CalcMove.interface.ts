import type { MoveCategory } from './MoveCategory.type';

export interface ICalcMove {
	name: string;
	bp: number;
	type: string;
	category: MoveCategory;
	isCrit: boolean;
	/** Hits of a move with a range of them. */
	hits: number;
	/** Doubled power, for a move with `canDouble`. */
	isDouble: boolean;
	/** How many times the effect added power, for a move with `linearAddBP`. */
	timesAffected: number;
	/** Which of the opponent's moves it answers, for a move with `usesOppMoves`. */
	usedOppMoveIndex: number;
}
