const TOURNAMENT_LINK =
	/^(?:https?:\/\/)?(?:www\.)?pokedata\.ovh\/standings2\/\d+(?:\/Masters)?\/?(?:[?#]\S*)?$/i;

/** A Pokedata tournament's link (the event or its Masters division); the API reads it again. */
export const isPokedataTournamentLink = (text: string) => TOURNAMENT_LINK.test(text.trim());
