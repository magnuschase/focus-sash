import { MATCH_SOURCE, type MatchSource } from '@focus-sash/contracts';

/** How the UI names where a match came from. */
export const MATCH_SOURCE_LABEL: Record<MatchSource, string> = {
	[MATCH_SOURCE.Showdown]: 'showdown',
	[MATCH_SOURCE.ChampionsManual]: 'champions notes',
	[MATCH_SOURCE.Limitless]: 'limitless',
	[MATCH_SOURCE.Pokedata]: 'pokedata',
};
