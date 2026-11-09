import type { ISourceState } from '@focus-sash/db';
import type { IRoundMatch } from './RoundMatch.interface';

/** What the source says of a round, for the fields the round's match takes from it. */
export const toSourceState = ({
	opponentName,
	roundLabel,
	bestOf,
	result,
	games,
	opponentTeam,
}: IRoundMatch): ISourceState => ({
	opponentName,
	roundLabel,
	bestOf,
	result,
	games,
	opponentTeam,
});
