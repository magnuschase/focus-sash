import { deriveMatchResult, type MatchResult } from '@focus-sash/contracts';

export interface ISetProblem {
	/** INVALID_GAMES (400) or SET_ALREADY_DECIDED (409). */
	code: 'INVALID_GAMES' | 'SET_ALREADY_DECIDED';
	message: string;
	/** The game it is about, e.g. "games.2". */
	field: string;
}

/**
 * Business rule 2: a Bo1 has one game and a Bo3 up to three, numbered in order; only the last game
 * may still be without a result, and no game follows one that decided the set (e.g. a third game
 * after 2–0). Null when the games are fine.
 */
export const findSetProblem = (
	bestOf: 1 | 3,
	results: Array<MatchResult | null>
): ISetProblem | null => {
	if (bestOf === 1 && results.length !== 1) {
		return { code: 'INVALID_GAMES', message: 'A Bo1 match has one game', field: 'games' };
	}
	const unfinished = results.findIndex((result) => result === null);
	if (unfinished !== -1 && unfinished < results.length - 1) {
		return {
			code: 'INVALID_GAMES',
			message: `Game ${unfinished + 1} needs a result before game ${unfinished + 2}`,
			field: `games.${unfinished}`,
		};
	}
	const decidedAfter = results.findIndex(
		(_, index) => deriveMatchResult(bestOf, results.slice(0, index + 1)) !== null
	);
	if (decidedAfter !== -1 && decidedAfter < results.length - 1) {
		return {
			code: 'SET_ALREADY_DECIDED',
			message: `The set was decided in game ${decidedAfter + 1}`,
			field: `games.${decidedAfter + 1}`,
		};
	}
	return null;
};
