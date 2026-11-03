import { Inject, Injectable } from '@nestjs/common';
import { and, asc, count, desc, eq, exists, ilike, inArray, or, sql, type SQL } from 'drizzle-orm';
import type { GamesQuery, MatchesQuery, TeamGamesFilter } from '@focus-sash/contracts';
import {
	gamePicks,
	games,
	matches,
	opponentTeamMembers,
	playerAliases,
	replays,
	species,
	teams,
	type Database,
} from '@focus-sash/db';
import type { RawGame } from '@focus-sash/pasrs';
import { escapeLike } from '../../common/database/escapeLike';
import { DATABASE } from '../../database/database.tokens';
import type { IGameRecord, IMatchesRepository, IPickRecord } from './MatchesRepository.interface';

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

@Injectable()
export class MatchesRepository implements IMatchesRepository {
	constructor(@Inject(DATABASE) private readonly db: Database) {}

	async isOwnTeam(userId: string, teamId: string) {
		const [team] = await this.db
			.select({ id: teams.id })
			.from(teams)
			.where(and(eq(teams.userId, userId), eq(teams.id, teamId)))
			.limit(1);
		return Boolean(team);
	}

	async findMatchPage(userId: string, query: MatchesQuery) {
		const where = and(
			this.teamFilter(userId, query),
			query.result ? eq(matches.result, query.result) : undefined,
			query.opponent ? ilike(matches.opponentName, `%${escapeLike(query.opponent)}%`) : undefined,
			query.opponentSpecies ? this.opponentHad(query.opponentSpecies) : undefined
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

	async findGamePage(userId: string, query: GamesQuery) {
		const where = and(
			this.teamFilter(userId, query),
			query.result ? eq(games.result, query.result) : undefined,
			query.opponentSpecies ? this.opponentHad(query.opponentSpecies) : undefined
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

	private teamFilter(userId: string, { teamId, source }: TeamGamesFilter) {
		return and(
			eq(matches.userId, userId),
			eq(matches.teamId, teamId),
			source?.length ? inArray(matches.source, source) : undefined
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
