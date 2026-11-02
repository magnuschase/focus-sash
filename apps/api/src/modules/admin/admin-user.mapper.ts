import { USER_ROLE, type AdminUser } from '@focus-sash/contracts';
import type { UserRecord } from './AdminUsersRepository.interface';

export const toAdminUserResponse = (record: UserRecord): AdminUser => ({
	id: record.id,
	name: record.name,
	email: record.email,
	image: record.image,
	role: record.role === USER_ROLE.Admin ? USER_ROLE.Admin : USER_ROLE.User,
	banned: record.banned,
	createdAt: record.createdAt.toISOString(),
});
