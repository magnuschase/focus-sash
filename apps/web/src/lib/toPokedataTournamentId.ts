const TOURNAMENT_LINK =
	/^(?:https?:\/\/)?(?:www\.)?pokedata\.ovh\/standings2\/(\d{1,20})(?:\/Masters)?\/?(?:[?#]\S*)?$/i;

/** A Pokedata tournament's id from its link (the event or its Masters division); null otherwise. */
export const toPokedataTournamentId = (text: string): string | null =>
	TOURNAMENT_LINK.exec(text.trim())?.[1] ?? null;
