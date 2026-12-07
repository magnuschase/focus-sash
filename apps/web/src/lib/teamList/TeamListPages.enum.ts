/** Which pages of the team list to make: the one for staff, the one for opponents, or both. */
export const TEAM_LIST_PAGES = {
	Both: 'both',
	Staff: 'staff',
	Opponents: 'opponents',
} as const;

export type TeamListPages = (typeof TEAM_LIST_PAGES)[keyof typeof TEAM_LIST_PAGES];
