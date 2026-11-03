import { Inject, Injectable } from '@nestjs/common';
import { and, asc, count, desc, eq, inArray, sql } from 'drizzle-orm';
import type { ImportJobReplaysQuery, ImportJobsQuery } from '@focus-sash/contracts';
import {
	formats,
	games,
	importJobReplays,
	importJobs,
	matches,
	playerAliases,
	recordMatchRevision,
	replays,
	species,
	teamMembers,
	teams,
	type Database,
} from '@focus-sash/db';
import { toId, type ITeamCandidate } from '@focus-sash/integrations';
import type { RawGame } from '@focus-sash/pasrs';
import { DATABASE } from '../../database/database.tokens';
import type {
	IImportedMatchRecord,
	IImportsRepository,
	INewImportJob,
} from './ImportsRepository.interface';

/** Replay rows per insert statement (three bind parameters each, well under Postgres' limit). */
const INSERT_CHUNK_SIZE = 1_000;

@Injectable()
export class ImportsRepository implements IImportsRepository {
	constructor(@Inject(DATABASE) private readonly db: Database) {}

	async findTeam(userId: string, teamId: string) {
		const [team] = await this.db
			.select({ archivedAt: teams.archivedAt })
			.from(teams)
			.where(and(eq(teams.userId, userId), eq(teams.id, teamId)))
			.limit(1);
		return team ?? null;
	}

	async hasShowdownAlias(userId: string) {
		const [alias] = await this.db
			.select({ id: playerAliases.id })
			.from(playerAliases)
			.where(and(eq(playerAliases.userId, userId), eq(playerAliases.platform, 'SHOWDOWN')))
			.limit(1);
		return Boolean(alias);
	}

	async findShowdownNames(userId: string) {
		const rows = await this.db
			.select({ handle: playerAliases.handle })
			.from(playerAliases)
			.where(and(eq(playerAliases.userId, userId), eq(playerAliases.platform, 'SHOWDOWN')));
		return rows.map((row) => row.handle);
	}

	async hasTeams(userId: string) {
		const [team] = await this.db
			.select({ id: teams.id })
			.from(teams)
			.where(eq(teams.userId, userId))
			.limit(1);
		return Boolean(team);
	}

	async isFormatAvailable(formatId: string) {
		const [format] = await this.db
			.select({ id: formats.id })
			.from(formats)
			.where(and(eq(formats.id, formatId), eq(formats.isActive, true)))
			.limit(1);
		return Boolean(format);
	}

	create({ urls, ...job }: INewImportJob) {
		return this.db.transaction(async (tx) => {
			const [created] = await tx
				.insert(importJobs)
				.values({ ...job, total: urls.length })
				.returning();
			if (!created) {
				throw new Error('Import job insert returned no row');
			}
			for (let start = 0; start < urls.length; start += INSERT_CHUNK_SIZE) {
				// eslint-disable-next-line no-await-in-loop -- chunks run sequentially inside one transaction
				await tx.insert(importJobReplays).values(
					urls.slice(start, start + INSERT_CHUNK_SIZE).map((url, index) => ({
						jobId: created.id,
						position: start + index + 1,
						url,
					}))
				);
			}
			return created;
		});
	}

	async findById(userId: string, jobId: string) {
		const [job] = await this.db
			.select()
			.from(importJobs)
			.where(and(eq(importJobs.userId, userId), eq(importJobs.id, jobId)))
			.limit(1);
		return job ?? null;
	}

	async findPage(userId: string, { page, pageSize, status }: ImportJobsQuery) {
		const where = and(
			eq(importJobs.userId, userId),
			status?.length ? inArray(importJobs.status, status) : undefined
		);
		const [items, totals] = await Promise.all([
			this.db
				.select()
				.from(importJobs)
				.where(where)
				.orderBy(desc(importJobs.createdAt), desc(importJobs.id))
				.limit(pageSize)
				.offset((page - 1) * pageSize),
			this.db.select({ total: count() }).from(importJobs).where(where),
		]);
		return { items, total: totals[0]?.total ?? 0 };
	}

	async findReplayPage(jobId: string, { page, pageSize, status }: ImportJobReplaysQuery) {
		const where = and(
			eq(importJobReplays.jobId, jobId),
			status ? eq(importJobReplays.status, status) : undefined
		);
		const [items, totals] = await Promise.all([
			this.db
				.select()
				.from(importJobReplays)
				.where(where)
				.orderBy(asc(importJobReplays.position))
				.limit(pageSize)
				.offset((page - 1) * pageSize),
			this.db.select({ total: count() }).from(importJobReplays).where(where),
		]);
		return { items, total: totals[0]?.total ?? 0 };
	}

	async findImportedMatches(userId: string): Promise<IImportedMatchRecord[]> {
		const rows = await this.db
			.selectDistinctOn([matches.id], {
				matchId: matches.id,
				teamId: matches.teamId,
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
			.where(and(eq(matches.userId, userId), eq(matches.source, 'SHOWDOWN')))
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

	async moveMatches(moves: Array<{ matchId: string; teamId: string }>, authorId: string) {
		await this.db.transaction(async (tx) => {
			for (const { matchId, teamId } of moves) {
				// eslint-disable-next-line no-await-in-loop -- one revision per match, in one transaction
				await tx
					.update(matches)
					.set({ teamId, version: sql`${matches.version} + 1` })
					.where(eq(matches.id, matchId));
				// eslint-disable-next-line no-await-in-loop -- one revision per match, in one transaction
				await recordMatchRevision(tx, { matchId, source: 'USER', authorId });
			}
		});
	}
}
