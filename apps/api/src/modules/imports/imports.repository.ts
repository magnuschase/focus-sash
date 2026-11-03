import { Inject, Injectable } from '@nestjs/common';
import { and, count, desc, eq } from 'drizzle-orm';
import type { PaginationQuery } from '@focus-sash/contracts';
import { formats, importJobs, playerAliases, teams, type Database } from '@focus-sash/db';
import { DATABASE } from '../../database/database.tokens';
import type { IImportsRepository, INewImportJob } from './ImportsRepository.interface';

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

	async isFormatAvailable(formatId: string) {
		const [format] = await this.db
			.select({ id: formats.id })
			.from(formats)
			.where(and(eq(formats.id, formatId), eq(formats.isActive, true)))
			.limit(1);
		return Boolean(format);
	}

	async create(job: INewImportJob) {
		const [created] = await this.db.insert(importJobs).values(job).returning();
		if (!created) {
			throw new Error('Import job insert returned no row');
		}
		return created;
	}

	async findById(userId: string, jobId: string) {
		const [job] = await this.db
			.select()
			.from(importJobs)
			.where(and(eq(importJobs.userId, userId), eq(importJobs.id, jobId)))
			.limit(1);
		return job ?? null;
	}

	async findPage(userId: string, { page, pageSize }: PaginationQuery) {
		const where = eq(importJobs.userId, userId);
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

	async markFailed(jobId: string, message: string, finishedAt: Date) {
		await this.db
			.update(importJobs)
			.set({
				status: 'FAILED',
				finishedAt,
				errors: [{ target: 'import', code: 'QUEUE_UNAVAILABLE', message }],
			})
			.where(eq(importJobs.id, jobId));
	}
}
