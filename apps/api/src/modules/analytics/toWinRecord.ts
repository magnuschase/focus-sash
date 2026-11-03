import type { MatchResult, WinRecord } from '@focus-sash/contracts';
import { toPercent } from './toPercent';

/** The record of the given results; games without a result are left out. */
export const toWinRecord = (results: Array<MatchResult | null>): WinRecord => {
	const decided = results.filter((result) => result !== null);
	const wins = decided.filter((result) => result === 'WIN').length;
	const losses = decided.filter((result) => result === 'LOSS').length;
	return { games: decided.length, wins, losses, winPct: toPercent(wins, decided.length) };
};
