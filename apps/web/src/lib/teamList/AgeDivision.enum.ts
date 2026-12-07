/** The age divisions of an official event, as the team list has them. */
export const AGE_DIVISION = {
	Juniors: 'juniors',
	Seniors: 'seniors',
	Masters: 'masters',
} as const;

export type AgeDivision = (typeof AGE_DIVISION)[keyof typeof AGE_DIVISION];
