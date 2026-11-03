export const MATCH_RESULT = {
	Win: 'WIN',
	Loss: 'LOSS',
	Tie: 'TIE',
} as const;

export type MatchResult = (typeof MATCH_RESULT)[keyof typeof MATCH_RESULT];
