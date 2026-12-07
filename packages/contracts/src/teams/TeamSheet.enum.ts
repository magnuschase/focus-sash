/**
 * How much of a team a paste shows: a closed team sheet has every set in full, an open one leaves
 * out Stat Points and IVs (an opponent may see the rest at an event, stat alignments included).
 */
export const TEAM_SHEET = {
	Closed: 'closed',
	Open: 'open',
} as const;

export type TeamSheet = (typeof TEAM_SHEET)[keyof typeof TEAM_SHEET];
