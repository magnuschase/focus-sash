import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, inArray, notInArray, sql } from 'drizzle-orm';
import {
	archetypes,
	gamePicks,
	games,
	matchArchetypes,
	matches,
	opponentTeamMembers,
	playerAliases,
	replays,
	species,
	teamMembers,
	teams,
	type Database,
} from '@focus-sash/db';
import type { RawGame } from '@focus-sash/pasrs';
import { DATABASE } from '../../database/database.tokens';
import type { IArchetypeTag } from './ArchetypeTag.interface';
import type {
	IAnalyticsRepository,
	IMatrixTeamRecord,
	ITeamGamesFilter,
} from './AnalyticsRepository.interface';
import type { IGamePick, ITeamGame } from './TeamGame.interface';

@Injectable()
export class AnalyticsRepository implements IAnalyticsRepository {
	constructor(@Inject(DATABASE) private readonly db: Database) {}

	async isOwnTeam(userId: string, teamId: string) {
		const [team] = await this.db
			.select({ id: teams.id })
			.from(teams)
			.where(and(eq(teams.userId, userId), eq(teams.id, teamId)))
			.limit(1);
		return Boolean(team);
	}

	findMembers(teamId: string) {
		return this.db
			.select({
				slot: teamMembers.slot,
				speciesId: teamMembers.speciesId,
				baseSpecies: species.baseSpecies,
				nickname: teamMembers.nickname,
				moves: teamMembers.moves,
			})
			.from(teamMembers)
			.innerJoin(species, eq(species.id, teamMembers.speciesId))
			.where(eq(teamMembers.teamId, teamId))
			.orderBy(asc(teamMembers.slot));
	}

	async findGames(filter: ITeamGamesFilter): Promise<ITeamGame[]> {
		const where = this.teamMatches(filter);
		const [gameRows, pickRows, sixRows] = await Promise.all([
			this.db
				.select({
					gameId: games.id,
					matchId: games.matchId,
					source: matches.source,
					result: games.result,
					matchResult: matches.result,
					bestOf: matches.bestOf,
					playedAt: sql<Date>`coalesce(${games.playedAt}, ${matches.playedAt})`.mapWith(
						(value: string | Date) => new Date(value)
					),
				})
				.from(games)
				.innerJoin(matches, eq(matches.id, games.matchId))
				.where(where)
				.orderBy(asc(matches.playedAt), asc(games.gameNumber)),
			this.db
				.select({
					gameId: gamePicks.gameId,
					side: gamePicks.side,
					speciesId: gamePicks.speciesId,
					order: gamePicks.pickOrder,
					megaEvolved: gamePicks.megaEvolved,
				})
				.from(gamePicks)
				.innerJoin(games, eq(games.id, gamePicks.gameId))
				.innerJoin(matches, eq(matches.id, games.matchId))
				.where(where)
				.orderBy(asc(gamePicks.pickOrder)),
			this.db
				.select({ matchId: opponentTeamMembers.matchId, speciesId: opponentTeamMembers.speciesId })
				.from(opponentTeamMembers)
				.innerJoin(matches, eq(matches.id, opponentTeamMembers.matchId))
				.where(where),
		]);

		const picksByGame = new Map<string, { self: IGamePick[]; opponent: IGamePick[] }>();
		pickRows.forEach(({ gameId, side, ...pick }) => {
			const picks = picksByGame.get(gameId) ?? { self: [], opponent: [] };
			(side === 'SELF' ? picks.self : picks.opponent).push(pick);
			picksByGame.set(gameId, picks);
		});
		const sixByMatch = new Map<string, string[]>();
		sixRows.forEach(({ matchId, speciesId }) => {
			sixByMatch.set(matchId, [...(sixByMatch.get(matchId) ?? []), speciesId]);
		});
		return gameRows.map((game) => ({
			...game,
			selfPicks: picksByGame.get(game.gameId)?.self ?? [],
			opponentPicks: picksByGame.get(game.gameId)?.opponent ?? [],
			opponentSix: sixByMatch.get(game.matchId) ?? [],
		}));
	}

	findReplayMoves(filter: ITeamGamesFilter) {
		return this.db
			.select({
				opponentName: matches.opponentName,
				raw: sql<Pick<RawGame, 'p1' | 'p2' | 'p1Moves' | 'p2Moves'>>`jsonb_build_object(
					'p1', ${replays.raw}->'p1', 'p2', ${replays.raw}->'p2',
					'p1Moves', ${replays.raw}->'p1Moves', 'p2Moves', ${replays.raw}->'p2Moves'
				)`,
			})
			.from(games)
			.innerJoin(matches, eq(matches.id, games.matchId))
			.innerJoin(replays, eq(replays.id, games.replayId))
			.where(this.teamMatches(filter));
	}

	async findShowdownNames(userId: string) {
		const rows = await this.db
			.select({ handle: playerAliases.handle })
			.from(playerAliases)
			.where(and(eq(playerAliases.userId, userId), eq(playerAliases.platform, 'SHOWDOWN')));
		return rows.map((row) => row.handle);
	}

	findSpecies(ids: string[]) {
		if (!ids.length) {
			return Promise.resolve([]);
		}
		return this.db
			.select({
				id: species.id,
				name: species.name,
				baseSpecies: species.baseSpecies,
				spriteId: species.spriteId,
			})
			.from(species)
			.where(inArray(species.id, [...new Set(ids)]));
	}

	async findArchetypeTags(matchIds: string[]): Promise<IArchetypeTag[]> {
		if (!matchIds.length) {
			return [];
		}
		return this.db
			.select({
				matchId: matchArchetypes.matchId,
				archetypeId: archetypes.id,
				name: archetypes.name,
				color: archetypes.color,
				userId: archetypes.userId,
				tagThreshold: archetypes.tagThreshold,
			})
			.from(matchArchetypes)
			.innerJoin(archetypes, eq(archetypes.id, matchArchetypes.archetypeId))
			.where(and(inArray(matchArchetypes.matchId, matchIds), eq(matchArchetypes.hidden, false)));
	}

	async findTeamsOfFormat(userId: string, formatId: string): Promise<IMatrixTeamRecord[]> {
		const rows = await this.db
			.select({
				id: teams.id,
				name: teams.name,
				isActive: teams.isActive,
				archivedAt: teams.archivedAt,
				speciesId: teamMembers.speciesId,
				speciesName: species.name,
				spriteId: species.spriteId,
			})
			.from(teams)
			.leftJoin(teamMembers, eq(teamMembers.teamId, teams.id))
			.leftJoin(species, eq(species.id, teamMembers.speciesId))
			.where(and(eq(teams.userId, userId), eq(teams.formatId, formatId)))
			.orderBy(sql`${teams.isActive} desc`, asc(teams.name), asc(teamMembers.slot));
		const byId = new Map<string, IMatrixTeamRecord>();
		rows.forEach(({ id, name, isActive, archivedAt, speciesId, speciesName, spriteId }) => {
			const team = byId.get(id) ?? { id, name, isActive, archived: archivedAt !== null, six: [] };
			if (speciesId && speciesName && spriteId) {
				team.six.push({ speciesId, name: speciesName, spriteId });
			}
			byId.set(id, team);
		});
		return [...byId.values()];
	}

	findMatrixCells(userId: string, formatId: string, excludeMatchIds: string[]) {
		return this.db
			.select({
				teamId: matches.teamId,
				archetypeId: archetypes.id,
				archetypeName: archetypes.name,
				archetypeColor: archetypes.color,
				wins: sql<number>`count(*) filter (where ${games.result} = 'WIN')`.mapWith(Number),
				losses: sql<number>`count(*) filter (where ${games.result} = 'LOSS')`.mapWith(Number),
				games: sql<number>`count(*) filter (where ${games.result} is not null)`.mapWith(Number),
			})
			.from(games)
			.innerJoin(matches, eq(matches.id, games.matchId))
			.innerJoin(
				matchArchetypes,
				and(eq(matchArchetypes.matchId, matches.id), eq(matchArchetypes.hidden, false))
			)
			.innerJoin(archetypes, eq(archetypes.id, matchArchetypes.archetypeId))
			.where(
				and(
					eq(matches.userId, userId),
					eq(matches.formatId, formatId),
					excludeMatchIds.length ? notInArray(matches.id, excludeMatchIds) : undefined
				)
			)
			.groupBy(matches.teamId, archetypes.id);
	}

	private teamMatches({ userId, teamId, sources, excludeMatchIds }: ITeamGamesFilter) {
		return and(
			eq(matches.userId, userId),
			eq(matches.teamId, teamId),
			sources.length ? inArray(matches.source, sources) : undefined,
			excludeMatchIds.length ? notInArray(matches.id, excludeMatchIds) : undefined
		);
	}
}
