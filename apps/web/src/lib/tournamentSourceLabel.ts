import { TOURNAMENT_SOURCE, type TournamentSource } from '@focus-sash/contracts';

export const TOURNAMENT_SOURCE_LABEL: Record<TournamentSource, string> = {
	[TOURNAMENT_SOURCE.Limitless]: 'Limitless',
	[TOURNAMENT_SOURCE.Pokedata]: 'Pokedata',
};
