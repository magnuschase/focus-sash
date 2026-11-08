import type { IMoveResult } from './MoveResult.interface';

export interface ICalcResult {
	/** The left Pokémon's moves against the right one, then the other way round. */
	moves: [IMoveResult[], IMoveResult[]];
	/** The move that does the most, to show first. */
	best: { side: 0 | 1; index: number };
	/** Each side's final Speed, with what is on the field. */
	speeds: [number, number];
}
