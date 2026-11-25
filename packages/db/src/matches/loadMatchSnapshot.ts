import { asc, eq, inArray } from 'drizzle-orm';
import { gamePicks, games, matches, opponentTeamMembers } from '../schema';
import type { DatabaseExecutor } from './DatabaseExecutor.type';
import type { IMatchSnapshot } from './MatchSnapshot.interface';

/** Reads a match and its opponent team, games and picks; null when the match does not exist. */
export const loadMatchSnapshot = async (
	db: DatabaseExecutor,
	matchId: string
): Promise<IMatchSnapshot | null> => {
	const [match] = await db.select().from(matches).where(eq(matches.id, matchId)).limit(1);
	if (!match) {
		return null;
	}
	const [opponentTeam, gameRows] = await Promise.all([
		db
			.select()
			.from(opponentTeamMembers)
			.where(eq(opponentTeamMembers.matchId, matchId))
			.orderBy(asc(opponentTeamMembers.slot)),
		db.select().from(games).where(eq(games.matchId, matchId)).orderBy(asc(games.gameNumber)),
	]);
	const picks = gameRows.length
		? await db
				.select()
				.from(gamePicks)
				.where(
					inArray(
						gamePicks.gameId,
						gameRows.map((game) => game.id)
					)
				)
				.orderBy(asc(gamePicks.side), asc(gamePicks.pickOrder))
		: [];

	return {
		match: {
			teamId: match.teamId,
			formatId: match.formatId,
			source: match.source,
			opponentName: match.opponentName,
			roundLabel: match.roundLabel,
			bestOf: match.bestOf,
			result: match.result,
			playedAt: match.playedAt.toISOString(),
			notes: match.notes,
		},
		opponentTeam: opponentTeam.map(({ slot, speciesId, item, ability, nature, evs, moves }) => ({
			slot,
			speciesId,
			item,
			ability,
			nature,
			...(evs ? { evs } : {}),
			moves,
		})),
		games: gameRows.map((game) => ({
			gameNumber: game.gameNumber,
			result: game.result,
			replayId: game.replayId,
			...(game.videoUrl ? { videoUrl: game.videoUrl } : {}),
			playedAt: game.playedAt?.toISOString() ?? null,
			notes: game.notes,
			picks: picks
				.filter((pick) => pick.gameId === game.id)
				.map(({ side, pickOrder, speciesId, megaEvolved, megaTurn }) => ({
					side,
					pickOrder,
					speciesId,
					megaEvolved,
					megaTurn,
				})),
		})),
	};
};
