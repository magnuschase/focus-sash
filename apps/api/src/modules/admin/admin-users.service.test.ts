import { describe, expect, it } from 'vitest';
import { USER_ROLE, type AdminUsersQuery, type UserRole } from '@focus-sash/contracts';
import { ConflictError } from '../../common/errors/ConflictError';
import { NotFoundError } from '../../common/errors/NotFoundError';
import { AdminUsersService } from './admin-users.service';
import type { IAdminUsersRepository, UserRecord } from './AdminUsersRepository.interface';

const makeUser = (id: string, role: UserRole): UserRecord => ({
	id,
	name: id,
	email: `${id}@example.com`,
	emailVerified: false,
	image: null,
	role,
	banned: false,
	banReason: null,
	banExpires: null,
	createdAt: new Date('2026-11-01T10:00:00Z'),
	updatedAt: new Date('2026-11-01T10:00:00Z'),
});

const setBanned = (users: UserRecord[], id: string, banned: boolean) => {
	const found = users.find((u) => u.id === id);
	if (!found) {
		return Promise.reject(new Error('missing'));
	}
	found.banned = banned;
	return Promise.resolve(found);
};

/** In-memory repository: enough to exercise the service's business rules without a database. */
const createRepository = (users: UserRecord[]): IAdminUsersRepository => ({
	findPage: (query: AdminUsersQuery) =>
		Promise.resolve({
			items: users.slice((query.page - 1) * query.pageSize, query.page * query.pageSize),
			total: users.length,
		}),
	findById: (id) => Promise.resolve(users.find((u) => u.id === id) ?? null),
	countByRole: (role) => Promise.resolve(users.filter((u) => u.role === role).length),
	updateRole: (id, role) => {
		const found = users.find((u) => u.id === id);
		if (!found) {
			return Promise.reject(new Error('missing'));
		}
		found.role = role;
		return Promise.resolve(found);
	},
	deactivate: (id) => setBanned(users, id, true),
	reactivate: (id) => setBanned(users, id, false),
});

describe('AdminUsersService', () => {
	it('returns a page with the requested page, pageSize and total', async () => {
		const service = new AdminUsersService(
			createRepository([makeUser('a', 'user'), makeUser('b', 'user'), makeUser('c', 'admin')])
		);

		const page = await service.listUsers({ page: 2, pageSize: 2 });

		expect(page).toMatchObject({ page: 2, pageSize: 2, total: 3 });
		expect(page.items.map((u) => u.id)).toEqual(['c']);
		expect(page.items[0]?.createdAt).toBe('2026-11-01T10:00:00.000Z');
	});

	it('promotes a user to admin', async () => {
		const service = new AdminUsersService(
			createRepository([makeUser('boss', 'admin'), makeUser('ash', 'user')])
		);

		const updated = await service.changeRole('boss', 'ash', USER_ROLE.Admin);

		expect(updated.role).toBe(USER_ROLE.Admin);
	});

	it('throws USER_NOT_FOUND for an unknown user', async () => {
		const service = new AdminUsersService(createRepository([makeUser('boss', 'admin')]));

		await expect(service.changeRole('boss', 'ghost', USER_ROLE.Admin)).rejects.toMatchObject({
			constructor: NotFoundError,
			code: 'USER_NOT_FOUND',
		});
	});

	it('does not let an admin demote themselves', async () => {
		const service = new AdminUsersService(
			createRepository([makeUser('boss', 'admin'), makeUser('second', 'admin')])
		);

		await expect(service.changeRole('boss', 'boss', USER_ROLE.User)).rejects.toMatchObject({
			constructor: ConflictError,
			code: 'CANNOT_DEMOTE_SELF',
		});
	});

	it('does not demote the last admin', async () => {
		const users = [makeUser('boss', 'admin'), makeUser('ash', 'user')];
		const service = new AdminUsersService(createRepository(users));

		// Even another admin (here an actor that is no longer in the list) cannot remove the last one.
		await expect(service.changeRole('former-admin', 'boss', USER_ROLE.User)).rejects.toMatchObject({
			code: 'LAST_ADMIN',
		});
	});

	it('lets an admin demote another admin while one remains', async () => {
		const service = new AdminUsersService(
			createRepository([makeUser('boss', 'admin'), makeUser('second', 'admin')])
		);

		const updated = await service.changeRole('boss', 'second', USER_ROLE.User);

		expect(updated.role).toBe(USER_ROLE.User);
	});

	it('deactivates a user and brings them back', async () => {
		const service = new AdminUsersService(createRepository([makeUser('ash', 'user')]));

		expect((await service.deactivate('ash')).banned).toBe(true);
		expect((await service.reactivate('ash')).banned).toBe(false);
	});

	it('does not deactivate an admin', async () => {
		const service = new AdminUsersService(
			createRepository([makeUser('boss', 'admin'), makeUser('second', 'admin')])
		);

		await expect(service.deactivate('second')).rejects.toMatchObject({
			constructor: ConflictError,
			code: 'CANNOT_DEACTIVATE_ADMIN',
		});
	});

	it('throws USER_NOT_FOUND when deactivating or reactivating an unknown user', async () => {
		const service = new AdminUsersService(createRepository([]));

		await expect(service.deactivate('ghost')).rejects.toMatchObject({ code: 'USER_NOT_FOUND' });
		await expect(service.reactivate('ghost')).rejects.toMatchObject({ code: 'USER_NOT_FOUND' });
	});

	it('does not make a deactivated user an admin', async () => {
		const service = new AdminUsersService(
			createRepository([makeUser('boss', 'admin'), { ...makeUser('ash', 'user'), banned: true }])
		);

		await expect(service.changeRole('boss', 'ash', USER_ROLE.Admin)).rejects.toMatchObject({
			constructor: ConflictError,
			code: 'USER_DEACTIVATED',
		});
	});
});
