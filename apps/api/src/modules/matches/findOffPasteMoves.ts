import { toId } from '@focus-sash/integrations';
import type { MoveTally } from '@focus-sash/pasrs';
import type { ITeamMemberMoves } from './MatchesRepository.interface';

export interface IOffPasteMoveRecord {
	/** The team member that used it; null when the Pokémon is not on the team. */
	member: ITeamMemberMoves | null;
	/** The Pokémon as the replay names it. */
	battleName: string;
	move: string;
	count: number;
}

/** The moves of a game's tallies that are not in the paste of the team member that used them. */
export const findOffPasteMoves = (
	tallies: MoveTally[],
	memberOf: (battleName: string) => ITeamMemberMoves | undefined
): IOffPasteMoveRecord[] =>
	tallies.flatMap((tally) => {
		const member = memberOf(tally.mon) ?? null;
		const inPaste = member?.moves.some((move) => toId(move) === toId(tally.move)) ?? false;
		return inPaste ? [] : [{ member, battleName: tally.mon, move: tally.move, count: tally.count }];
	});
