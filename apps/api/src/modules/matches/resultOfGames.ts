import { deriveMatchResult, type MatchResult } from '@focus-sash/contracts';
import { matches } from '@focus-sash/db';
import { sql, type SQL } from 'drizzle-orm';

/**
 * A match's result from its games. Until they decide it, a tournament round keeps the result its
 * source gave: an official round comes with who won, and its games are the player's to note.
 */
export const resultOfGames = (
	bestOf: number,
	results: Array<MatchResult | null>
): MatchResult | SQL =>
	deriveMatchResult(bestOf, results) ?? sql`(${matches.sourceState}->>'result')::match_result`;
