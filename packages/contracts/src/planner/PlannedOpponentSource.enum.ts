/** Where a planned opponent's six came from. */
export const PLANNED_OPPONENT_SOURCE = {
	/** Typed in or pasted. */
	Manual: 'MANUAL',
	/** The opponent team of one of the user's matches. */
	FromMatch: 'FROM_MATCH',
	/** A team from a tournament. */
	Limitless: 'LIMITLESS',
} as const;

export type PlannedOpponentSource =
	(typeof PLANNED_OPPONENT_SOURCE)[keyof typeof PLANNED_OPPONENT_SOURCE];
