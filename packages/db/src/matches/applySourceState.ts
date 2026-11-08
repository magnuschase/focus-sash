import { and, eq, gt, sql } from 'drizzle-orm';
import { retagMatches } from '../archetypes/retagMatches';
import { games, matches, opponentTeamMembers } from '../schema';
import type { DatabaseExecutor } from './DatabaseExecutor.type';
import { recordMatchRevision } from './recordMatchRevision';
import type { ISourceState } from './SourceState.interface';

type GameResult = (typeof games.$inferInsert)['result'];
type MatchResult = (typeof matches.$inferInsert)['result'];

/**
 * Makes the match say what its source says now of the fields it owns, keeping the user's notes,
 * picks, tags and Stat Points: its games keep their notes and picks (one the source no longer has
 * goes), the opponent's team sheet is the source's. The state becomes the match's baseline, any proposal is
 * gone, and a SYNC revision records it (by `authorId` when the user took it). Call it in a
 * transaction.
 */
export const applySourceState = async (
	db: DatabaseExecutor,
	matchId: string,
	state: ISourceState,
	authorId: string | null = null
) => {
	const [match] = await db
		.update(matches)
		.set({
			opponentName: state.opponentName,
			roundLabel: state.roundLabel,
			bestOf: state.bestOf,
			result: state.result as MatchResult,
			sourceState: state,
			sourceProposal: null,
			version: sql`${matches.version} + 1`,
		})
		.where(eq(matches.id, matchId))
		.returning({ userId: matches.userId });
	if (!match) {
		return;
	}
	const stored = await db
		.select({ gameNumber: games.gameNumber })
		.from(games)
		.where(eq(games.matchId, matchId));
	const numbers = new Set(stored.map((game) => game.gameNumber));
	for (const [index, result] of state.games.entries()) {
		const gameNumber = index + 1;
		// eslint-disable-next-line no-await-in-loop -- at most three games, inside the transaction
		await (numbers.has(gameNumber)
			? db
					.update(games)
					.set({ result: result as GameResult })
					.where(and(eq(games.matchId, matchId), eq(games.gameNumber, gameNumber)))
			: db
					.insert(games)
					.values({ matchId, userId: match.userId, gameNumber, result: result as GameResult }));
	}
	await db
		.delete(games)
		.where(and(eq(games.matchId, matchId), gt(games.gameNumber, state.games.length)));
	// A team sheet does not show Stat Points: those the user noted stay with their Pokémon.
	const spreads = new Map(
		(
			await db
				.select({ speciesId: opponentTeamMembers.speciesId, evs: opponentTeamMembers.evs })
				.from(opponentTeamMembers)
				.where(eq(opponentTeamMembers.matchId, matchId))
		).map(({ speciesId, evs }) => [speciesId, evs])
	);
	await db.delete(opponentTeamMembers).where(eq(opponentTeamMembers.matchId, matchId));
	if (state.opponentTeam.length) {
		await db.insert(opponentTeamMembers).values(
			state.opponentTeam.map((member, index) => ({
				...member,
				evs: spreads.get(member.speciesId) ?? null,
				matchId,
				slot: index + 1,
			}))
		);
	}
	await retagMatches(db, { matchIds: [matchId] });
	await recordMatchRevision(db, { matchId, source: 'SYNC', authorId });
};
