import { Inject, Injectable } from '@nestjs/common';
import { user, type Database } from '@focus-sash/db';
import { USER_ROLE } from '@focus-sash/contracts';
import { and, eq, lt } from 'drizzle-orm';
import { DATABASE } from '../database/database.tokens';

@Injectable()
export class AccountsRepository {
	constructor(@Inject(DATABASE) private readonly db: Database) {}

	/**
	 * Deletes accounts created before `createdBefore` whose address was never confirmed; returns how
	 * many. They could not sign in, so they hold nothing. Deactivated ones stay, to keep the address
	 * from signing up again, and so does an admin made one before confirming.
	 */
	async deleteUnconfirmed(createdBefore: Date) {
		const deleted = await this.db
			.delete(user)
			.where(
				and(
					eq(user.emailVerified, false),
					lt(user.createdAt, createdBefore),
					eq(user.banned, false),
					eq(user.role, USER_ROLE.User)
				)
			)
			.returning({ id: user.id });
		return deleted.length;
	}
}
