import { Inject, Injectable } from '@nestjs/common';
import { and, asc, count, desc, eq, inArray } from 'drizzle-orm';
import type { ImportJobReplaysQuery, ImportJobsQuery } from '@focus-sash/contracts';
import {
	formats,
	importJobReplays,
	importJobs,
	playerAliases,
	teams,
	type Database,
} from '@focus-sash/db';
import { DATABASE } from '../../database/database.tokens';
import type { IImportsRepository, INewImportJob } from './ImportsRepository.interface';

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
}
