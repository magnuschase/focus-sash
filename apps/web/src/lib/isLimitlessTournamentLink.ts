const TOURNAMENT =
	/^(?:[0-9a-f]{24}|(?:https?:\/\/)?play\.limitlesstcg\.com\/tournament\/[0-9a-f]{24}(?:[/?#]\S*)?)$/i;

/** A Limitless tournament's link (any of its pages) or its id; the API reads it again. */
export const isLimitlessTournamentLink = (text: string) => TOURNAMENT.test(text.trim());
