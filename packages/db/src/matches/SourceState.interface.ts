import type { IImportedSet } from '../schema/imports';

/**
 * What a match's source (a Limitless round) says of the fields it owns: the opponent, the round,
 * the result and each game's, and the opponent's team sheet. Notes, picks and tags are the user's.
 */
export interface ISourceState {
	opponentName: string;
	roundLabel: string | null;
	bestOf: number;
	result: string | null;
	/** Each game's result, in order. */
	games: Array<string | null>;
	/** In team sheet order. */
	opponentTeam: IImportedSet[];
}
