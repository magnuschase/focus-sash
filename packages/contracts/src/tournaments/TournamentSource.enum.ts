/** Where a tournament comes from. */
export const TOURNAMENT_SOURCE = {
	Limitless: 'LIMITLESS',
} as const;

export type TournamentSource = (typeof TOURNAMENT_SOURCE)[keyof typeof TOURNAMENT_SOURCE];
