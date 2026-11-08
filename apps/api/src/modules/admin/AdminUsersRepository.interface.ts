import type { AdminUsersQuery, UserRole } from '@focus-sash/contracts';
import type { user } from '@focus-sash/db';

export type UserRecord = typeof user.$inferSelect;

/** Data access needed by AdminUsersService; implemented with Drizzle, faked in unit tests. */
export interface IAdminUsersRepository {
	findPage(query: AdminUsersQuery): Promise<{ items: UserRecord[]; total: number }>;
	findById(id: string): Promise<UserRecord | null>;
	countByRole(role: UserRole): Promise<number>;
	updateRole(id: string, role: UserRole): Promise<UserRecord>;
	/** Marks the user as banned and deletes their sessions, in one transaction. */
	deactivate(id: string): Promise<UserRecord>;
	reactivate(id: string): Promise<UserRecord>;
}
