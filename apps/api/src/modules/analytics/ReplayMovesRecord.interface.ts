import type { RawGame } from '@focus-sash/pasrs';

/** The move counts of a replay of the team's, with what tells the user's side. */
export interface IReplayMovesRecord {
	opponentName: string;
	raw: Pick<RawGame, 'p1' | 'p2' | 'p1Moves' | 'p2Moves'>;
}
