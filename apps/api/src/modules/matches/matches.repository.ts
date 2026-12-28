import { Inject, Injectable } from '@nestjs/common';
import {
	and,
	asc,
	count,
	desc,
	eq,
	exists,
	ilike,
	inArray,
	isNotNull,
	isNull,
	ne,
	notInArray,
	or,
	sql,
	type SQL,
} from 'drizzle-orm';
import {
	deriveMatchResult,
	type GameInput,
	type GamePickInput,
	type GamesQuery,
	type MatchesQuery,
	type MatchSource,
	type TeamGamesFilter,
	type UpdateMatch,
} from '@focus-sash/contracts';
import {
	applySourceState,
	archetypeAppliesTo,
	archetypes,
	findOrCreateTags,
	findSheetNames as loadSheetNames,
	isUniqueViolation,
	loadSourceState,
	gamePicks,
	games,
	matchArchetypes,
	matchRevisions,
	matches,
	opponentTeamMembers,
	playerAliases,
	recordMatchRevision,
	retagMatches,
	replays,
	species,
	teamMembers,
	teams,
	tournaments,
	type Database,
	type DatabaseExecutor,
	type IMatchSnapshot,
	type ISourceState,
} from '@focus-sash/db';
import { toId, type ITeamCandidate } from '@focus-sash/integrations';
import type { RawGame } from '@focus-sash/pasrs';
import { wordPatterns } from '../../common/database/wordPatterns';
import { DATABASE } from '../../database/database.tokens';
import type {
	IGameMovesRecord,
	IGameRecord,
	IImportedMatchRecord,
	IListRestriction,
	IMatchTagRecord,
	IMatchesRepository,
	INewMatchRecord,
	IRevisionRecord,
	MatchRecord,
	IPickRecord,
	ITeamMemberMoves,
} from './MatchesRepository.interface';
import { resultOfGames } from './resultOfGames';

/** A game row as the queries return it, with its replay folded into one field. */
const toGameRecord = ({
	replayId,
	replayPassword,
	replayRaw,
	playedAt,
	...game
}: {
	id: string;
	matchId: string;
	gameNumber: number;
	result: IGameRecord['result'];
	playedAt: string;
	notes: string;
	videoUrl: string | null;
	reviewedAt: Date | null;
	source: IGameRecord['source'];
	opponentName: string;
	bestOf: number;
	replayId: string | null;
	replayPassword: string | null;
	replayRaw: Pick<RawGame, 'p1' | 'p2' | 'elo'> | null;
}): IGameRecord => ({
	...game,
	playedAt: new Date(playedAt),
	replay: replayId && replayRaw ? { id: replayId, password: replayPassword, raw: replayRaw } : null,
});

/** Games the user marked as reviewed, or those they have not. */
const reviewedFilter = (reviewed: boolean) =>
	reviewed ? isNotNull(games.reviewedAt) : isNull(games.reviewedAt);

/** The rows of a game's picks, both sides in pick order. */
const pickRows = (
	gameId: string,
	{ picks, opponentPicks }: Pick<GameInput, 'picks' | 'opponentPicks'>
) => {
	const side = (which: 'SELF' | 'OPPONENT', list: GamePickInput[]) =>
		list.map((pick, order) => ({
			gameId,
			side: which,
			pickOrder: order + 1,
			speciesId: pick.speciesId,
			megaEvolved: pick.megaEvolved,
			megaTurn: pick.megaEvolved ? pick.megaTurn : null,
		}));
	return [...side('SELF', picks), ...side('OPPONENT', opponentPicks)];
};

/**
 * After the match's games changed: recomputes its result and when it was played from the games,
 * bumps its version and stores a USER revision.
 */
const refreshMatch = async (tx: DatabaseExecutor, matchId: string, authorId: string) => {
	const [match] = await tx
		.select({ bestOf: matches.bestOf, playedAt: matches.playedAt })
		.from(matches)
		.where(eq(matches.id, matchId));
	const setGames = await tx
		.select({ result: games.result, playedAt: games.playedAt })
		.from(games)
		.where(eq(games.matchId, matchId))
		.orderBy(asc(games.gameNumber));
	const firstPlayed = setGames
		.map((game) => game.playedAt)
		.filter((date): date is Date => date !== null)
		.reduce((earliest, date) => (date < earliest ? date : earliest), match?.playedAt ?? new Date());
	await tx
		.update(matches)
		.set({
			result: resultOfGames(
				match?.bestOf ?? 3,
				setGames.map((game) => game.result)
			),
			playedAt: firstPlayed,
			version: sql`${matches.version} + 1`,
		})
		.where(eq(matches.id, matchId));
	await retagMatches(tx, { matchIds: [matchId] });
	await recordMatchRevision(tx, { matchId, source: 'USER', authorId });
};

@Injectable()
export class MatchesRepository implements IMatchesRepository {
	constructor(@Inject(DATABASE) private readonly db: Database) {}

	async findTeam(userId: string, teamId: string) {
		const [team] = await this.db
			.select({ formatId: teams.formatId, archivedAt: teams.archivedAt })
			.from(teams)
			.where(and(eq(teams.userId, userId), eq(teams.id, teamId)))
			.limit(1);
		return team ?? null;
	}

	findOwnMatches(userId: string, matchIds: string[]) {
		return this.db
			.select({
				id: matches.id,
				teamId: matches.teamId,
				formatId: matches.formatId,
				filedByUser: matches.filedByUser,
				version: matches.version,
			})
			.from(matches)
			.where(and(eq(matches.userId, userId), inArray(matches.id, matchIds)));
	}

	async createMatch(
		{ userId, teamId, formatId, notes, imported }: INewMatchRecord,
		authorId: string | null
	) {
		try {
			return await this.db.transaction(async (tx) => {
				const [match] = await tx
					.insert(matches)
					.values({
						userId,
						teamId,
						formatId,
						source: imported?.source ?? 'CHAMPIONS_MANUAL',
						opponentName: notes.opponentName,
						roundLabel: notes.roundLabel,
						bestOf: notes.bestOf,
						result:
							deriveMatchResult(
								notes.bestOf,
								notes.games.map((game) => game.result)
							) ?? (imported?.sourceState?.result as MatchRecord['result'] | undefined),
						playedAt: new Date(notes.playedAt),
						notes: notes.notes,
						sourceState: imported?.sourceState,
						tournamentId: imported?.tournament?.id ?? null,
						tournamentRoundKey: imported?.tournament?.roundKey ?? null,
						filedByUser: imported?.filedByUser ?? false,
					})
					.returning({ id: matches.id });
				const matchId = match?.id ?? '';
				if (notes.opponentTeam.length) {
					await tx
						.insert(opponentTeamMembers)
						.values(
							notes.opponentTeam.map((member, index) => ({ ...member, matchId, slot: index + 1 }))
						);
				}
				const stored = await tx
					.insert(games)
					.values(
						notes.games.map((game, index) => ({
							matchId,
							userId,
							gameNumber: index + 1,
							result: game.result,
							notes: game.notes,
							videoUrl: game.videoUrl,
							playedAt: imported?.gamePlayedAt[index] ?? null,
							reviewedAt: imported?.gameReviewedAt[index] ?? null,
						}))
					)
					.returning({ id: games.id, gameNumber: games.gameNumber });
				const picks = stored.flatMap(({ id, gameNumber }) => {
					const game = notes.games[gameNumber - 1];
					return game ? pickRows(id, game) : [];
				});
				if (picks.length) {
					await tx.insert(gamePicks).values(picks);
				}
				const tags = imported?.tags ?? [];
				for (const hidden of [false, true]) {
					// eslint-disable-next-line no-await-in-loop -- the shown tags, then those taken off
					const archetypeIds = await findOrCreateTags(
						tx,
						{ userId, formatId },
						tags.filter((tag) => tag.hidden === hidden).map((tag) => tag.name)
					);
					if (archetypeIds.length) {
						// eslint-disable-next-line no-await-in-loop -- inside the match's transaction
						await tx
							.insert(matchArchetypes)
							.values(
								archetypeIds.map((archetypeId) => ({
									matchId,
									archetypeId,
									assignedBy: 'USER' as const,
									hidden,
								}))
							)
							.onConflictDoNothing();
					}
				}
				await retagMatches(tx, { matchIds: [matchId] });
				await recordMatchRevision(tx, {
					matchId,
					source: imported ? 'IMPORT' : 'USER',
					authorId,
				});
				return matchId;
			});
		} catch (error) {
			if (isUniqueViolation(error, 'matches_user_tournament_round_unique')) {
				return null;
			}
			throw error;
		}
	}

	async setReviewedAt(userId: string, gameId: string, reviewedAt: Date | null) {
		const updated = await this.db
			.update(games)
			.set({ reviewedAt })
			.where(and(eq(games.id, gameId), eq(games.userId, userId)))
			.returning({ id: games.id });
		return updated.length > 0;
	}

	findSourceState(matchId: string) {
		return loadSourceState(this.db, matchId);
	}

	async takeSourceProposal(matchId: string, proposal: ISourceState, authorId: string) {
		await this.db.transaction((tx) => applySourceState(tx, matchId, proposal, authorId));
	}

	async keepOwnVersion(matchId: string, proposal: ISourceState) {
		await this.db
			.update(matches)
			.set({ sourceState: proposal, sourceProposal: null })
			.where(eq(matches.id, matchId));
	}

	async hasMatch(
		userId: string,
		teamId: string,
		{
			source,
			opponentName,
			playedAt,
		}: { source: MatchSource; opponentName: string; playedAt: Date }
	) {
		const [row] = await this.db
			.select({ id: matches.id })
			.from(matches)
			.where(
				and(
					eq(matches.userId, userId),
					eq(matches.teamId, teamId),
					eq(matches.source, source),
					eq(matches.opponentName, opponentName),
					eq(matches.playedAt, playedAt)
				)
			)
			.limit(1);
		return Boolean(row);
	}

	async updateMatch(matchId: string, userId: string, edit: UpdateMatch) {
		return this.db.transaction(async (tx) => {
			const [updated] = await tx
				.update(matches)
				.set({
					opponentName: edit.opponentName,
					roundLabel: edit.roundLabel,
					bestOf: edit.bestOf,
					result: resultOfGames(
						edit.bestOf,
						edit.games.map((game) => game.result)
					),
					playedAt: new Date(edit.playedAt),
					notes: edit.notes,
					version: sql`${matches.version} + 1`,
				})
				// Optimistic locking: only the version the edit was made from.
				.where(and(eq(matches.id, matchId), eq(matches.version, edit.version)))
				.returning({ id: matches.id });
			if (!updated) {
				return false;
			}
			await tx.delete(opponentTeamMembers).where(eq(opponentTeamMembers.matchId, matchId));
			if (edit.opponentTeam.length) {
				await tx
					.insert(opponentTeamMembers)
					.values(
						edit.opponentTeam.map((member, index) => ({ ...member, matchId, slot: index + 1 }))
					);
			}
			const keptIds = edit.games.flatMap((game) => game.id ?? []);
			await tx
				.delete(games)
				.where(
					and(
						eq(games.matchId, matchId),
						keptIds.length ? notInArray(games.id, keptIds) : undefined
					)
				);
			if (keptIds.length) {
				await tx.delete(gamePicks).where(inArray(gamePicks.gameId, keptIds));
			}
			// Kept games come first and in order, so each takes a number no higher than its own.
			for (const [index, game] of edit.games.entries()) {
				const values = {
					gameNumber: index + 1,
					result: game.result,
					notes: game.notes,
					videoUrl: game.videoUrl,
				};
				let gameId = game.id;
				if (gameId) {
					// eslint-disable-next-line no-await-in-loop -- in order, so numbers stay unique
					await tx.update(games).set(values).where(eq(games.id, gameId));
				} else {
					// eslint-disable-next-line no-await-in-loop -- in order, so numbers stay unique
					const [created] = await tx
						.insert(games)
						.values({ ...values, matchId, userId })
						.returning({ id: games.id });
					gameId = created?.id;
				}
				const rows = gameId ? pickRows(gameId, game) : [];
				if (rows.length) {
					// eslint-disable-next-line no-await-in-loop -- the game's id comes first
					await tx.insert(gamePicks).values(rows);
				}
			}
			await retagMatches(tx, { matchIds: [matchId] });
			await recordMatchRevision(tx, { matchId, source: 'USER', authorId: userId });
			return true;
		});
	}

	findOpponentTeam(matchId: string) {
		return this.db
			.select({
				slot: opponentTeamMembers.slot,
				speciesId: opponentTeamMembers.speciesId,
				item: opponentTeamMembers.item,
				ability: opponentTeamMembers.ability,
				nature: opponentTeamMembers.nature,
				evs: opponentTeamMembers.evs,
				moves: opponentTeamMembers.moves,
			})
			.from(opponentTeamMembers)
			.where(eq(opponentTeamMembers.matchId, matchId))
			.orderBy(asc(opponentTeamMembers.slot));
	}

	findRevisions(matchId: string): Promise<IRevisionRecord[]> {
		return this.db
			.select({
				revision: matchRevisions.revision,
				source: matchRevisions.source,
				createdAt: matchRevisions.createdAt,
				snapshot: matchRevisions.snapshot,
			})
			.from(matchRevisions)
			.where(eq(matchRevisions.matchId, matchId))
			.orderBy(asc(matchRevisions.revision));
	}

	async findReplaysInOtherMatches(userId: string, matchId: string, replayIds: string[]) {
		if (!replayIds.length) {
			return [];
		}
		const rows = await this.db
			.select({ replayId: games.replayId })
			.from(games)
			.where(
				and(
					eq(games.userId, userId),
					ne(games.matchId, matchId),
					inArray(games.replayId, replayIds)
				)
			);
		return rows.flatMap((row) => (row.replayId ? [row.replayId] : []));
	}

	async restoreMatch(
		matchId: string,
		userId: string,
		snapshot: IMatchSnapshot,
		expectedVersion: number
	) {
		return this.db.transaction(async (tx) => {
			const { match } = snapshot;
			const [restored] = await tx
				.update(matches)
				.set({
					opponentName: match.opponentName,
					roundLabel: match.roundLabel,
					bestOf: match.bestOf,
					result: match.result as MatchRecord['result'],
					playedAt: new Date(match.playedAt),
					notes: match.notes,
					version: sql`${matches.version} + 1`,
				})
				.where(and(eq(matches.id, matchId), eq(matches.version, expectedVersion)))
				.returning({ id: matches.id });
			if (!restored) {
				return false;
			}
			await tx.delete(opponentTeamMembers).where(eq(opponentTeamMembers.matchId, matchId));
			if (snapshot.opponentTeam.length) {
				await tx
					.insert(opponentTeamMembers)
					.values(snapshot.opponentTeam.map((member) => ({ ...member, matchId })));
			}
			// The games come back as they were, each with its replay; their picks go with them.
			await tx.delete(games).where(eq(games.matchId, matchId));
			if (snapshot.games.length) {
				const stored = await tx
					.insert(games)
					.values(
						snapshot.games.map((game) => ({
							matchId,
							userId,
							gameNumber: game.gameNumber,
							result: game.result as MatchRecord['result'],
							replayId: game.replayId,
							videoUrl: game.videoUrl ?? null,
							playedAt: game.playedAt ? new Date(game.playedAt) : null,
							notes: game.notes,
						}))
					)
					.returning({ id: games.id, gameNumber: games.gameNumber });
				const picks = stored.flatMap(({ id, gameNumber }) =>
					(snapshot.games.find((game) => game.gameNumber === gameNumber)?.picks ?? []).map(
						(pick) => ({ ...pick, gameId: id, side: pick.side as IPickRecord['side'] })
					)
				);
				if (picks.length) {
					await tx.insert(gamePicks).values(picks);
				}
			}
			await retagMatches(tx, { matchIds: [matchId] });
			await recordMatchRevision(tx, { matchId, source: 'USER', authorId: userId });
			return true;
		});
	}

	async findTags(matchIds: string[]) {
		const tags = new Map<string, IMatchTagRecord[]>();
		if (!matchIds.length) {
			return tags;
		}
		const rows = await this.db
			.select({
				matchId: matchArchetypes.matchId,
				archetypeId: matchArchetypes.archetypeId,
				name: archetypes.name,
				color: archetypes.color,
				assignedBy: matchArchetypes.assignedBy,
				score: matchArchetypes.score,
			})
			.from(matchArchetypes)
			.innerJoin(archetypes, eq(archetypes.id, matchArchetypes.archetypeId))
			.where(and(inArray(matchArchetypes.matchId, matchIds), eq(matchArchetypes.hidden, false)))
			.orderBy(asc(archetypes.name));
		rows.forEach(({ matchId, ...tag }) => tags.set(matchId, [...(tags.get(matchId) ?? []), tag]));
		return tags;
	}

	async findTaggableArchetypes(userId: string, formatId: string) {
		const rows = await this.db
			.select({ id: archetypes.id })
			.from(archetypes)
			.where(
				and(
					archetypeAppliesTo(formatId),
					or(isNull(archetypes.userId), eq(archetypes.userId, userId))
				)
			);
		return rows.map((row) => row.id);
	}

	async setTags(
		{ id: matchId, userId, formatId }: { id: string; userId: string; formatId: string },
		archetypeIds: string[],
		names: string[]
	) {
		await this.db.transaction(async (tx) => {
			const named = await findOrCreateTags(tx, { userId, formatId }, names);
			const wanted = [...new Set([...archetypeIds, ...named])];
			const current = await tx
				.select({ archetypeId: matchArchetypes.archetypeId, score: matchArchetypes.score })
				.from(matchArchetypes)
				.where(eq(matchArchetypes.matchId, matchId));
			await tx.delete(matchArchetypes).where(eq(matchArchetypes.matchId, matchId));
			// What the user keeps is theirs; what they took off stays off, so tagging leaves it.
			const rows = [
				...wanted.map((archetypeId) => ({
					matchId,
					archetypeId,
					assignedBy: 'USER' as const,
					score: current.find((tag) => tag.archetypeId === archetypeId)?.score ?? null,
					hidden: false,
				})),
				...current
					.filter((tag) => !wanted.includes(tag.archetypeId))
					.map((tag) => ({
						matchId,
						archetypeId: tag.archetypeId,
						assignedBy: 'USER' as const,
						score: tag.score,
						hidden: true,
					})),
			];
			if (rows.length) {
				await tx.insert(matchArchetypes).values(rows);
			}
		});
	}

	async findReplayLogs(replayIds: string[]) {
		if (!replayIds.length) {
			return new Map<string, string>();
		}
		const rows = await this.db
			.select({ id: replays.id, log: replays.log })
			.from(replays)
			.where(inArray(replays.id, replayIds));
		return new Map(rows.map((row) => [row.id, row.log]));
	}

	async findSheetNames(itemIds: string[], moveIds: string[], speciesIds: string[]) {
		const { items, moves, abilities } = await loadSheetNames(this.db, {
			itemIds,
			moveIds,
			speciesIds,
		});
		return { items, moves, abilities };
	}

	findMatches(matchIds: string[]) {
		if (!matchIds.length) {
			return Promise.resolve([]);
		}
		return this.db.select().from(matches).where(inArray(matches.id, matchIds));
	}

	async deleteMatches(matchIds: string[]) {
		await this.db.delete(matches).where(inArray(matches.id, matchIds));
	}

	async isOwnTeam(userId: string, teamId: string) {
		const [team] = await this.db
			.select({ id: teams.id })
			.from(teams)
			.where(and(eq(teams.userId, userId), eq(teams.id, teamId)))
			.limit(1);
		return Boolean(team);
	}

	async findMatchPage(userId: string, query: MatchesQuery, only: IListRestriction) {
		if (only.matchIds?.length === 0) {
			return { items: [], total: 0 };
		}
		const where = and(
			this.teamFilter(userId, query),
			only.matchIds ? inArray(matches.id, only.matchIds) : undefined,
			only.excludeMatchIds?.length ? notInArray(matches.id, only.excludeMatchIds) : undefined,
			query.result ? eq(matches.result, query.result) : undefined,
			...this.sharedFilters(query)
		);
		const [items, totals] = await Promise.all([
			this.db
				.select()
				.from(matches)
				.where(where)
				.orderBy(desc(matches.playedAt), desc(matches.id))
				.limit(query.pageSize)
				.offset((query.page - 1) * query.pageSize),
			this.db.select({ total: count() }).from(matches).where(where),
		]);
		return { items, total: totals[0]?.total ?? 0 };
	}

	async findGamePage(userId: string, query: GamesQuery, only: IListRestriction) {
		if (only.gameIds?.length === 0) {
			return { items: [], total: 0 };
		}
		const where = and(
			this.teamFilter(userId, query),
			only.gameIds ? inArray(games.id, only.gameIds) : undefined,
			only.excludeMatchIds?.length ? notInArray(games.matchId, only.excludeMatchIds) : undefined,
			query.result ? eq(games.result, query.result) : undefined,
			query.reviewed === undefined ? undefined : reviewedFilter(query.reviewed),
			...this.sharedFilters(query)
		);
		const [items, totals] = await Promise.all([
			this.gameRows(where)
				.orderBy(
					desc(sql`coalesce(${games.playedAt}, ${matches.playedAt})`),
					desc(games.gameNumber)
				)
				.limit(query.pageSize)
				.offset((query.page - 1) * query.pageSize),
			this.db
				.select({ total: count() })
				.from(games)
				.innerJoin(matches, eq(matches.id, games.matchId))
				.where(where),
		]);
		return { items: items.map(toGameRecord), total: totals[0]?.total ?? 0 };
	}

	findMembers(teamId: string): Promise<ITeamMemberMoves[]> {
		return this.db
			.select({
				slot: teamMembers.slot,
				speciesId: teamMembers.speciesId,
				speciesName: species.name,
				baseSpecies: species.baseSpecies,
				spriteId: species.spriteId,
				nickname: teamMembers.nickname,
				moves: teamMembers.moves,
			})
			.from(teamMembers)
			.innerJoin(species, eq(species.id, teamMembers.speciesId))
			.where(eq(teamMembers.teamId, teamId))
			.orderBy(asc(teamMembers.slot));
	}

	findGameMoves(userId: string, teamId: string, gameIds?: string[]): Promise<IGameMovesRecord[]> {
		if (gameIds?.length === 0) {
			return Promise.resolve([]);
		}
		return this.db
			.select({
				gameId: games.id,
				opponentName: matches.opponentName,
				raw: sql<IGameMovesRecord['raw']>`jsonb_build_object(
					'p1', ${replays.raw}->'p1', 'p2', ${replays.raw}->'p2',
					'p1Moves', ${replays.raw}->'p1Moves', 'p2Moves', ${replays.raw}->'p2Moves'
				)`,
			})
			.from(games)
			.innerJoin(matches, eq(matches.id, games.matchId))
			.innerJoin(replays, eq(replays.id, games.replayId))
			.where(
				and(
					eq(matches.userId, userId),
					eq(matches.teamId, teamId),
					gameIds ? inArray(games.id, gameIds) : undefined
				)
			);
	}

	async findGamesOfMatches(matchIds: string[]) {
		if (!matchIds.length) {
			return [];
		}
		const rows = await this.gameRows(inArray(games.matchId, matchIds)).orderBy(
			asc(games.gameNumber)
		);
		return rows.map(toGameRecord);
	}

	async findPicks(gameIds: string[]): Promise<IPickRecord[]> {
		if (!gameIds.length) {
			return [];
		}
		return this.db
			.select({
				gameId: gamePicks.gameId,
				side: gamePicks.side,
				order: gamePicks.pickOrder,
				speciesId: gamePicks.speciesId,
				megaEvolved: gamePicks.megaEvolved,
				megaTurn: gamePicks.megaTurn,
			})
			.from(gamePicks)
			.where(inArray(gamePicks.gameId, gameIds))
			.orderBy(asc(gamePicks.pickOrder));
	}

	async findOpponentSixes(matchIds: string[]) {
		const sixes = new Map<string, string[]>();
		if (!matchIds.length) {
			return sixes;
		}
		const rows = await this.db
			.select({ matchId: opponentTeamMembers.matchId, speciesId: opponentTeamMembers.speciesId })
			.from(opponentTeamMembers)
			.where(inArray(opponentTeamMembers.matchId, matchIds))
			.orderBy(asc(opponentTeamMembers.slot));
		rows.forEach(({ matchId, speciesId }) => {
			sixes.set(matchId, [...(sixes.get(matchId) ?? []), speciesId]);
		});
		return sixes;
	}

	findSpecies(ids: string[]) {
		if (!ids.length) {
			return Promise.resolve([]);
		}
		return this.db
			.select({ id: species.id, name: species.name, spriteId: species.spriteId })
			.from(species)
			.where(inArray(species.id, [...new Set(ids)]));
	}

	async findShowdownNames(userId: string) {
		const rows = await this.db
			.select({ handle: playerAliases.handle })
			.from(playerAliases)
			.where(and(eq(playerAliases.userId, userId), eq(playerAliases.platform, 'SHOWDOWN')));
		return rows.map((row) => row.handle);
	}

	async findImportedMatches(userId: string, teamId?: string): Promise<IImportedMatchRecord[]> {
		const rows = await this.db
			.selectDistinctOn([matches.id], {
				matchId: matches.id,
				teamId: matches.teamId,
				filedByUser: matches.filedByUser,
				formatId: matches.formatId,
				opponentName: matches.opponentName,
				raw: sql<Pick<RawGame, 'p1' | 'p2' | 'team1' | 'team2'>>`jsonb_build_object(
					'p1', ${replays.raw}->'p1', 'p2', ${replays.raw}->'p2',
					'team1', ${replays.raw}->'team1', 'team2', ${replays.raw}->'team2'
				)`,
			})
			.from(matches)
			.innerJoin(games, eq(games.matchId, matches.id))
			.innerJoin(replays, eq(replays.id, games.replayId))
			.where(
				and(
					eq(matches.userId, userId),
					eq(matches.source, 'SHOWDOWN'),
					teamId ? eq(matches.teamId, teamId) : undefined
				)
			)
			.orderBy(matches.id, asc(games.gameNumber));
		return rows;
	}

	async findTeamCandidates(userId: string): Promise<ITeamCandidate[]> {
		const rows = await this.db
			.select({
				id: teams.id,
				formatId: teams.formatId,
				isActive: teams.isActive,
				archivedAt: teams.archivedAt,
				updatedAt: teams.updatedAt,
				speciesId: teamMembers.speciesId,
			})
			.from(teams)
			.leftJoin(teamMembers, eq(teamMembers.teamId, teams.id))
			.where(eq(teams.userId, userId));
		const byId = new Map<string, ITeamCandidate>();
		rows.forEach(({ id, formatId, isActive, archivedAt, updatedAt, speciesId }) => {
			const team = byId.get(id) ?? {
				id,
				formatId,
				speciesIds: [],
				isActive,
				archived: archivedAt !== null,
				updatedAt,
			};
			if (speciesId) {
				team.speciesIds.push(speciesId);
			}
			byId.set(id, team);
		});
		return [...byId.values()];
	}

	async findBaseSpecies() {
		const rows = await this.db
			.select({ id: species.id, baseSpecies: species.baseSpecies })
			.from(species);
		return new Map(rows.map((row) => [row.id, toId(row.baseSpecies)]));
	}

	async moveMatches(
		moves: Array<{ matchId: string; teamId: string }>,
		authorId: string,
		filedByUser: boolean
	) {
		await this.db.transaction(async (tx) => {
			for (const { matchId, teamId } of moves) {
				// eslint-disable-next-line no-await-in-loop -- one revision per match, in one transaction
				await tx
					.update(matches)
					.set({ teamId, filedByUser, version: sql`${matches.version} + 1` })
					.where(eq(matches.id, matchId));
				// eslint-disable-next-line no-await-in-loop -- one revision per match, in one transaction
				await recordMatchRevision(tx, { matchId, source: 'USER', authorId });
			}
		});
	}

	async keepMatches(matchIds: string[], authorId: string) {
		await this.db.transaction(async (tx) => {
			for (const matchId of matchIds) {
				// eslint-disable-next-line no-await-in-loop -- one revision per match, in one transaction
				await tx
					.update(matches)
					.set({ filedByUser: true, version: sql`${matches.version} + 1` })
					.where(eq(matches.id, matchId));
				// eslint-disable-next-line no-await-in-loop -- one revision per match, in one transaction
				await recordMatchRevision(tx, { matchId, source: 'USER', authorId });
			}
		});
	}

	async findSetGames(userId: string) {
		const rows = await this.db
			.select({
				matchId: matches.id,
				createdAt: matches.createdAt,
				gameNumber: games.gameNumber,
				setId: replays.bestOfSetId,
			})
			.from(games)
			.innerJoin(matches, eq(matches.id, games.matchId))
			.innerJoin(replays, eq(replays.id, games.replayId))
			.where(and(eq(matches.userId, userId), isNotNull(replays.bestOfSetId)));
		return rows.flatMap(({ setId, ...row }) => (setId ? [{ ...row, setId }] : []));
	}

	async mergeMatches(keepId: string, otherIds: string[], authorId: string) {
		await this.db.transaction(async (tx) => {
			const [keepSix] = await tx
				.select({ slot: opponentTeamMembers.slot })
				.from(opponentTeamMembers)
				.where(eq(opponentTeamMembers.matchId, keepId))
				.limit(1);
			if (!keepSix) {
				// Keep the opponent's six one of the merged matches knew.
				const otherSix = await tx
					.select()
					.from(opponentTeamMembers)
					.where(inArray(opponentTeamMembers.matchId, otherIds));
				const [firstMatchId] = otherSix.map((member) => member.matchId);
				const six = otherSix.filter((member) => member.matchId === firstMatchId);
				if (six.length) {
					await tx
						.insert(opponentTeamMembers)
						.values(six.map((member) => ({ ...member, matchId: keepId })));
				}
			}
			await tx.update(games).set({ matchId: keepId }).where(inArray(games.matchId, otherIds));
			await tx.delete(matches).where(inArray(matches.id, otherIds));
			await refreshMatch(tx, keepId, authorId);
		});
	}

	async findOwnGame(userId: string, gameId: string) {
		const [game] = await this.db
			.select({ id: games.id, matchId: games.matchId })
			.from(games)
			.where(and(eq(games.userId, userId), eq(games.id, gameId)))
			.limit(1);
		return game ?? null;
	}

	async deleteGame(gameId: string, matchId: string, authorId: string) {
		return this.db.transaction(async (tx) => {
			const setGames = await tx
				.select({ id: games.id })
				.from(games)
				.where(eq(games.matchId, matchId))
				.orderBy(asc(games.gameNumber));
			if (setGames.length <= 1) {
				await tx.delete(matches).where(eq(matches.id, matchId));
				return { matchDeleted: true };
			}
			await tx.delete(games).where(eq(games.id, gameId));
			// Number the games left 1, 2… again; in order, so no two share a number on the way.
			const left = setGames.filter((game) => game.id !== gameId);
			for (const [index, game] of left.entries()) {
				// eslint-disable-next-line no-await-in-loop -- one game at a time keeps numbers unique
				await tx
					.update(games)
					.set({ gameNumber: index + 1 })
					.where(eq(games.id, game.id));
			}
			await refreshMatch(tx, matchId, authorId);
			return { matchDeleted: false };
		});
	}

	private teamFilter(userId: string, { teamId, source }: Pick<MatchesQuery, 'teamId' | 'source'>) {
		return and(
			eq(matches.userId, userId),
			teamId ? eq(matches.teamId, teamId) : undefined,
			source?.length ? inArray(matches.source, source) : undefined
		);
	}

	/** The filters of matches that games share (a game is filtered by its match). */
	private sharedFilters({
		bestOf,
		archetypeId,
		opponent,
		opponentSpecies,
	}: Partial<TeamGamesFilter>): Array<SQL | undefined> {
		return [
			bestOf ? eq(matches.bestOf, bestOf) : undefined,
			archetypeId?.length ? this.taggedWith(archetypeId) : undefined,
			...wordPatterns(opponent ?? '').map((pattern) => this.opponentNamed(pattern)),
			...(opponentSpecies ?? []).map((speciesId) => this.opponentHad(speciesId)),
		];
	}

	/**
	 * The opponent's name, the name of the tournament the match was played at or the match's title
	 * is like the pattern.
	 */
	private opponentNamed(pattern: string): SQL | undefined {
		return or(
			ilike(matches.opponentName, pattern),
			ilike(matches.roundLabel, pattern),
			exists(
				this.db
					.select({ id: tournaments.id })
					.from(tournaments)
					.where(and(eq(tournaments.id, matches.tournamentId), ilike(tournaments.name, pattern)))
			)
		);
	}

	/** The match is tagged with one of the archetypes. */
	private taggedWith(archetypeIds: string[]): SQL {
		return exists(
			this.db
				.select({ archetypeId: matchArchetypes.archetypeId })
				.from(matchArchetypes)
				.where(
					and(
						eq(matchArchetypes.matchId, matches.id),
						inArray(matchArchetypes.archetypeId, archetypeIds),
						eq(matchArchetypes.hidden, false)
					)
				)
		);
	}

	/** The opponent had the species in their six or brought it to one of the match's games. */
	private opponentHad(speciesId: string): SQL | undefined {
		return or(
			exists(
				this.db
					.select({ slot: opponentTeamMembers.slot })
					.from(opponentTeamMembers)
					.where(
						and(
							eq(opponentTeamMembers.matchId, matches.id),
							eq(opponentTeamMembers.speciesId, speciesId)
						)
					)
			),
			exists(
				this.db
					.select({ order: gamePicks.pickOrder })
					.from(gamePicks)
					.innerJoin(games, eq(games.id, gamePicks.gameId))
					.where(
						and(
							eq(games.matchId, matches.id),
							eq(gamePicks.side, 'OPPONENT'),
							eq(gamePicks.speciesId, speciesId)
						)
					)
			)
		);
	}

	private gameRows(where: SQL | undefined) {
		return this.db
			.select({
				id: games.id,
				matchId: games.matchId,
				gameNumber: games.gameNumber,
				result: games.result,
				playedAt: sql<string>`coalesce(${games.playedAt}, ${matches.playedAt})`,
				notes: games.notes,
				videoUrl: games.videoUrl,
				reviewedAt: games.reviewedAt,
				source: matches.source,
				opponentName: matches.opponentName,
				bestOf: matches.bestOf,
				replayId: replays.id,
				replayPassword: replays.password,
				replayRaw: sql<Pick<
					RawGame,
					'p1' | 'p2' | 'elo'
				> | null>`case when ${replays.id} is null then null else jsonb_build_object('p1', ${replays.raw}->'p1', 'p2', ${replays.raw}->'p2', 'elo', ${replays.raw}->'elo') end`,
			})
			.from(games)
			.innerJoin(matches, eq(matches.id, games.matchId))
			.leftJoin(replays, eq(replays.id, games.replayId))
			.where(where)
			.$dynamic();
	}
}
