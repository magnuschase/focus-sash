const TOURNAMENT_ID = /^[0-9a-f]{24}$/i;
const TOURNAMENT_LINK =
	/^(?:https?:\/\/)?play\.limitlesstcg\.com\/tournament\/([0-9a-f]{24})(?:[/?#]\S*)?$/i;

/** A Limitless tournament's id from its link (any of its pages) or the id itself; null otherwise. */
export const toLimitlessTournamentId = (text: string): string | null => {
	const input = text.trim();
	if (TOURNAMENT_ID.test(input)) {
		return input.toLowerCase();
	}
	return TOURNAMENT_LINK.exec(input)?.[1]?.toLowerCase() ?? null;
};
