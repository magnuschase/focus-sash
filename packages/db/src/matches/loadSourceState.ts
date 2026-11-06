import { asc, eq } from 'drizzle-orm';
import { games, matches, opponentTeamMembers } from '../schema';
import type { DatabaseExecutor } from './DatabaseExecutor.type';
import type { ISourceState } from './SourceState.interface';

/** What the match says now of the fields its source owns; null when it does not exist. */
export const loadSourceState = async (
	db: DatabaseExecutor,
	matchId: string
): Promise<ISourceState | null> => {
	const [match] = await db.select().from(matches).where(eq(matches.id, matchId)).limit(1);
	if (!match) {
		return null;
	}
	const gameRows = await db
		.select({ result: games.result })
		.from(games)
		.where(eq(games.matchId, matchId))
		.orderBy(asc(games.gameNumber));
	const members = await db
		.select()
		.from(opponentTeamMembers)
		.where(eq(opponentTeamMembers.matchId, matchId))
		.orderBy(asc(opponentTeamMembers.slot));
	return {
		opponentName: match.opponentName,
		roundLabel: match.roundLabel,
		bestOf: match.bestOf,
		result: match.result,
		games: gameRows.map((game) => game.result),
		opponentTeam: members.map(({ speciesId, item, ability, nature, moves }) => ({
			speciesId,
			item,
			ability,
			nature,
			moves,
		})),
	};
};
