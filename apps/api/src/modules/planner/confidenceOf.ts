import { MATCH_CONFIDENCE, type MatchConfidence } from '@focus-sash/contracts';

/** At least this many of the six in common make a possible match. */
export const POSSIBLE_SHARED = 4;

/**
 * Whether a match was played against a planned opponent, by the two opponent teams: confirmed for
 * the same six, possible with at least four in common. A form counts as its Pokémon, as team
 * preview hides some forms. Null when neither.
 */
export const confidenceOf = (
	planned: string[],
	played: string[],
	baseOf: (speciesId: string) => string
): { confidence: MatchConfidence; shared: number } | null => {
	const playedBases = new Set(played.map(baseOf));
	const shared = new Set(planned.map(baseOf).filter((base) => playedBases.has(base))).size;
	if (planned.length === 6 && playedBases.size === 6 && shared === 6) {
		return { confidence: MATCH_CONFIDENCE.Confirmed, shared };
	}
	return shared >= POSSIBLE_SHARED ? { confidence: MATCH_CONFIDENCE.Possible, shared } : null;
};
