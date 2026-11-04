/** How surely a match was played against a planned opponent, by its opponent team. */
export const MATCH_CONFIDENCE = {
	/** The same six. */
	Confirmed: 'CONFIRMED',
	/** At least four of the six in common. */
	Possible: 'POSSIBLE',
} as const;

export type MatchConfidence = (typeof MATCH_CONFIDENCE)[keyof typeof MATCH_CONFIDENCE];
