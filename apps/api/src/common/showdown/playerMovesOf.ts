import type { MoveTally, RawGame } from '@focus-sash/pasrs';
import { pickPlayerName } from './pickPlayerName';

/** The user's side of a replay's move counts; empty when the replay does not tell their side. */
export const playerMovesOf = (
	raw: Pick<RawGame, 'p1' | 'p2' | 'p1Moves' | 'p2Moves'>,
	opponentName: string,
	showdownNames: string[]
): MoveTally[] => {
	const player = pickPlayerName(raw, opponentName, showdownNames);
	if (player === null) {
		return [];
	}
	return (player === raw.p1 ? raw.p1Moves : raw.p2Moves) ?? [];
};
