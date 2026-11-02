import { Inject, Injectable } from '@nestjs/common';
import { and, asc, count, eq } from 'drizzle-orm';
import type { CreatePlayerAlias, PlayerPlatform } from '@focus-sash/contracts';
import { playerAliases, type Database } from '@focus-sash/db';
import { DATABASE } from '../../database/database.tokens';
import type { IAliasesRepository } from './AliasesRepository.interface';

@Injectable()
export class AliasesRepository implements IAliasesRepository {
	constructor(@Inject(DATABASE) private readonly db: Database) {}

	findAll(userId: string) {
		return this.db
			.select()
			.from(playerAliases)
			.where(eq(playerAliases.userId, userId))
			.orderBy(asc(playerAliases.platform), asc(playerAliases.createdAt));
	}

	async countByPlatform(userId: string, platform: PlayerPlatform) {
		const [row] = await this.db
			.select({ total: count() })
			.from(playerAliases)
			.where(and(eq(playerAliases.userId, userId), eq(playerAliases.platform, platform)));
		return row?.total ?? 0;
	}

	async create(userId: string, alias: CreatePlayerAlias) {
		const [created] = await this.db
			.insert(playerAliases)
			.values({ userId, ...alias })
			.returning();
		if (!created) {
			throw new Error('Alias insert returned no row');
		}
		return created;
	}

	async delete(userId: string, aliasId: string) {
		const deleted = await this.db
			.delete(playerAliases)
			.where(and(eq(playerAliases.userId, userId), eq(playerAliases.id, aliasId)))
			.returning({ id: playerAliases.id });
		return deleted.length > 0;
	}
}
