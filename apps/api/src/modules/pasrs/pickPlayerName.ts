import type { RawGame } from '@focus-sash/pasrs';
import { toId } from '@focus-sash/integrations';

/**
 * The user's name in a replay: the side that is not the match's opponent, or else the side played
 * under one of the user's Showdown names. Null when neither tells (PASRS then reports an error row).
 */
export const pickPlayerName = (
	raw: Pick<RawGame, 'p1' | 'p2'>,
	opponentName: string,
	showdownNames: string[]
): string | null => {
	const opponent = toId(opponentName);
	if (toId(raw.p1) === opponent && toId(raw.p2) !== opponent) {
		return raw.p2;
	}
	if (toId(raw.p2) === opponent && toId(raw.p1) !== opponent) {
		return raw.p1;
	}
	const names = new Set(showdownNames.map(toId));
	return [raw.p1, raw.p2].find((name) => names.has(toId(name))) ?? null;
};
