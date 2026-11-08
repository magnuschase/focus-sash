import { Inject, Injectable } from '@nestjs/common';
import { and, count, desc, eq, ilike, or } from 'drizzle-orm';
import type { AdminUsersQuery, UserRole } from '@focus-sash/contracts';
import { session, user, type Database } from '@focus-sash/db';
import { DATABASE } from '../../database/database.tokens';
import type { IAdminUsersRepository, UserRecord } from './AdminUsersRepository.interface';
import { escapeLike } from '../../common/database/escapeLike';

@Injectable()
export class AdminUsersRepository implements IAdminUsersRepository {
	constructor(@Inject(DATABASE) private readonly db: Database) {}

	async findPage({ page, pageSize, q, role }: AdminUsersQuery) {
		const pattern = q ? `%${escapeLike(q)}%` : undefined;
		const where = and(
			pattern ? or(ilike(user.name, pattern), ilike(user.email, pattern)) : undefined,
			role ? eq(user.role, role) : undefined
		);

		const [items, totals] = await Promise.all([
			this.db
				.select()
				.from(user)
				.where(where)
				.orderBy(desc(user.createdAt), user.id)
				.limit(pageSize)
				.offset((page - 1) * pageSize),
			this.db.select({ total: count() }).from(user).where(where),
		]);

		return { items, total: totals[0]?.total ?? 0 };
	}

	async findById(id: string): Promise<UserRecord | null> {
		const [found] = await this.db.select().from(user).where(eq(user.id, id)).limit(1);
		return found ?? null;
	}

	async countByRole(role: UserRole) {
		const [result] = await this.db.select({ total: count() }).from(user).where(eq(user.role, role));
		return result?.total ?? 0;
	}

	async updateRole(id: string, role: UserRole) {
		const [updated] = await this.db.update(user).set({ role }).where(eq(user.id, id)).returning();
		if (!updated) {
			throw new Error(`User ${id} disappeared during role update`);
		}
		return updated;
	}

	deactivate(id: string) {
		return this.db.transaction(async (tx) => {
			const [updated] = await tx
				.update(user)
				.set({ banned: true })
				.where(eq(user.id, id))
				.returning();
			if (!updated) {
				throw new Error(`User ${id} disappeared during deactivation`);
			}
			// Better Auth refuses new sessions of a banned user; the open ones have to go.
			await tx.delete(session).where(eq(session.userId, id));
			return updated;
		});
	}

	async reactivate(id: string) {
		const [updated] = await this.db
			.update(user)
			.set({ banned: false, banReason: null, banExpires: null })
			.where(eq(user.id, id))
			.returning();
		if (!updated) {
			throw new Error(`User ${id} disappeared during reactivation`);
		}
		return updated;
	}
}
