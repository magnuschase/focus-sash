const PICKS = /^games\.(\d+)\.(picks|opponentPicks)(?:\.\d+)?$/;
const GAME = /^games\.(\d+)$/;
const SLOT = /^opponentTeam\.(\d+)$/;

/**
 * The notebook field an API error detail is about (e.g. `games.0.picks.1` → that game's side of
 * the user), or null when it is about the whole match.
 */
export const toNotebookErrorPath = (field: string): string | null => {
	const picks = PICKS.exec(field);
	if (picks) {
		return `games.${picks[1]}.${picks[2] === 'picks' ? 'self' : 'opponent'}`;
	}
	const game = GAME.exec(field);
	if (game) {
		return `games.${game[1]}.result`;
	}
	const slot = SLOT.exec(field);
	return slot ? `opponentTeam.${slot[1]}.mon` : null;
};
