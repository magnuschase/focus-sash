import type { TeamMoves } from '@focus-sash/contracts';
import { toId } from '@focus-sash/integrations';
import { createBattleNameLookup } from '../../common/showdown/createBattleNameLookup';
import { playerMovesOf } from '../../common/showdown/playerMovesOf';
import type { MonLookup } from './MonLookup.type';
import type { IReplayMovesRecord } from './ReplayMovesRecord.interface';
import type { ITeamMemberRecord } from './TeamMemberRecord.interface';
import { toPercent } from './toPercent';

/**
 * Every move the six used in the team's replays, most used first, marked when it is one of the
 * paste's four. Replays log a Pokémon by its in-battle name: the nickname, or else the base species
 * (e.g. "Urshifu" for Urshifu-Rapid-Strike).
 */
export const computeMoves = (
	replays: IReplayMovesRecord[],
	members: ITeamMemberRecord[],
	showdownNames: string[],
	mon: MonLookup
): TeamMoves => {
	const battleName = (member: ITeamMemberRecord) => member.nickname ?? member.baseSpecies;
	const counts = new Map(members.map((member) => [member.slot, new Map<string, number>()]));
	const memberOf = createBattleNameLookup(members, (member) => mon(member.speciesId).name);

	replays.forEach(({ raw, opponentName }) => {
		playerMovesOf(raw, opponentName, showdownNames).forEach((tally) => {
			const member = memberOf(tally.mon);
			const moves = member ? counts.get(member.slot) : undefined;
			if (moves) {
				moves.set(tally.move, (moves.get(tally.move) ?? 0) + tally.count);
			}
		});
	});

	return {
		replayGames: replays.length,
		members: members.map((member) => {
			const moves = [...(counts.get(member.slot) ?? new Map<string, number>())];
			const uses = moves.reduce((total, [, count]) => total + count, 0);
			const paste = new Set(member.moves.map(toId));
			return {
				mon: mon(member.speciesId),
				displayName: battleName(member),
				uses,
				moves: moves
					.sort(([, a], [, b]) => b - a)
					.map(([move, count]) => ({
						move,
						count,
						pct: toPercent(count, uses) ?? 0,
						inPaste: paste.has(toId(move)),
					})),
			};
		}),
	};
};
