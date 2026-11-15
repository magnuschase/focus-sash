import type { LimitlessResult } from './LimitlessResult.type';

/** One finished round of a player's tournament, from their side. */
export interface ILimitlessRound {
	/** Unique in the tournament: the round, and for a top cut its bracket match, e.g. "7:T8-3". */
	key: string;
	round: number;
	phase: number;
	/** e.g. "Swiss R3", "Top 8", "Finals". */
	label: string;
	/**
	 * 3 when its game scores decide it as a Bo3, or for an official round (a Bo3 set whose games are
	 * not known); otherwise it is one game with its result.
	 */
	bestOf: 1 | 3;
	/** The opponent's username. */
	opponent: string;
	result: LimitlessResult;
	/** Each game's result in order; null for a game whose result is not known. */
	games: Array<LimitlessResult | null>;
}
