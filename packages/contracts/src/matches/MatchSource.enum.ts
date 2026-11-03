/** Where a match came from; every source fills the same match, game and pick tables. */
export const MATCH_SOURCE = {
	Showdown: 'SHOWDOWN',
	ChampionsManual: 'CHAMPIONS_MANUAL',
	Limitless: 'LIMITLESS',
	Pokedata: 'POKEDATA',
} as const;

export type MatchSource = (typeof MATCH_SOURCE)[keyof typeof MATCH_SOURCE];
