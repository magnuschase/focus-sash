import type { MoveCategory } from './MoveCategory.type';

/** A move as the data has it; the engine reads more flags than the API needs. */
export interface IMoveData {
	bp: number;
	type: string;
	category: MoveCategory;
	alwaysCrit?: boolean;
	hitRange?: number | number[];
	canDouble?: boolean;
	linearAddBP?: number;
	usesOppMoves?: boolean;
	isPledge?: boolean;
	isOHKO?: boolean;
}
