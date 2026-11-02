import { USER_ROLE, type UserRole } from '@focus-sash/contracts';
import type { ISessionUser } from './SessionUser.interface';

interface IBetterAuthUser {
	id: string;
	name: string;
	email: string;
	image?: string | null;
	role?: string | null;
	createdAt: Date;
}

const toUserRole = (role: string | null | undefined): UserRole =>
	role === USER_ROLE.Admin ? USER_ROLE.Admin : USER_ROLE.User;

export const toSessionUser = (user: IBetterAuthUser): ISessionUser => ({
	id: user.id,
	name: user.name,
	email: user.email,
	image: user.image ?? null,
	role: toUserRole(user.role),
	createdAt: user.createdAt,
});
