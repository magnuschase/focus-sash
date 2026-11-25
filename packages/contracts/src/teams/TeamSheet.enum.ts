/**
 * How much of a team a paste shows: a closed team sheet has every set in full, an open one leaves
 * out natures, Stat Points and IVs (what an opponent may see at an event).
 */
export const TEAM_SHEET = {
	Closed: 'closed',
	Open: 'open',
} as const;

export type TeamSheet = (typeof TEAM_SHEET)[keyof typeof TEAM_SHEET];
