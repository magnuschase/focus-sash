import { Inject, Injectable } from '@nestjs/common';
import {
	USER_ROLE,
	type AdminUserPage,
	type AdminUsersQuery,
	type AdminUser,
	type UserRole,
} from '@focus-sash/contracts';
import { ConflictError } from '../../common/errors/ConflictError';
import { NotFoundError } from '../../common/errors/NotFoundError';
import { toAdminUserResponse } from './admin-user.mapper';
import { ADMIN_USERS_REPOSITORY } from './admin.tokens';
import type { IAdminUsersRepository } from './AdminUsersRepository.interface';

@Injectable()
export class AdminUsersService {
	constructor(
		@Inject(ADMIN_USERS_REPOSITORY) private readonly usersRepository: IAdminUsersRepository
	) {}

	async listUsers(query: AdminUsersQuery): Promise<AdminUserPage> {
		const { items, total } = await this.usersRepository.findPage(query);
		return {
			items: items.map(toAdminUserResponse),
			page: query.page,
			pageSize: query.pageSize,
			total,
		};
	}

	/**
	 * Business rules: an admin cannot demote themselves, and the last admin cannot be demoted,
	 * so the app can never end up without an administrator.
	 */
	async changeRole(actorId: string, targetId: string, role: UserRole): Promise<AdminUser> {
		const target = await this.findTarget(targetId);
		if (target.role === role) {
			return toAdminUserResponse(target);
		}
		if (role === USER_ROLE.Admin && target.banned) {
			throw new ConflictError(
				'Reactivate the account before making it an admin',
				'USER_DEACTIVATED'
			);
		}

		const isDemotion = target.role === USER_ROLE.Admin && role !== USER_ROLE.Admin;
		if (isDemotion && actorId === targetId) {
			throw new ConflictError('Admins cannot remove their own admin role', 'CANNOT_DEMOTE_SELF');
		}
		if (isDemotion && (await this.usersRepository.countByRole(USER_ROLE.Admin)) <= 1) {
			throw new ConflictError('The last admin cannot be demoted', 'LAST_ADMIN');
		}

		return toAdminUserResponse(await this.usersRepository.updateRole(targetId, role));
	}

	/**
	 * Signs the user out everywhere and refuses their sign-ins; everything they noted stays. Business
	 * rule: an admin has to be made a user first, so admins cannot lock themselves out and the rules
	 * of `changeRole` keep the app from ending up without an administrator.
	 */
	async deactivate(targetId: string): Promise<AdminUser> {
		const target = await this.findTarget(targetId);
		if (target.role === USER_ROLE.Admin) {
			throw new ConflictError(
				'Make this admin a user before deactivating the account',
				'CANNOT_DEACTIVATE_ADMIN'
			);
		}
		return toAdminUserResponse(
			target.banned ? target : await this.usersRepository.deactivate(targetId)
		);
	}

	async reactivate(targetId: string): Promise<AdminUser> {
		const target = await this.findTarget(targetId);
		return toAdminUserResponse(
			target.banned ? await this.usersRepository.reactivate(targetId) : target
		);
	}

	private async findTarget(id: string) {
		const target = await this.usersRepository.findById(id);
		if (!target) {
			throw new NotFoundError('User not found', 'USER_NOT_FOUND');
		}
		return target;
	}
}
