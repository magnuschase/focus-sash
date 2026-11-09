const TOURNAMENT_LINK =
	/^(?:https?:\/\/)?(?:www\.)?pokedata\.ovh\/standings2\/(\d+)(?:\/Masters)?\/?(?:[?#].*)?$/i;

/** A tournament's id from its Pokedata link (the event or its Masters division); null otherwise. */
export const parsePokedataTournamentId = (text: string): string | null =>
	TOURNAMENT_LINK.exec(text.trim())?.[1] ?? null;
