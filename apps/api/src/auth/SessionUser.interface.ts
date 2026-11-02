import type { UserRole } from '@focus-sash/contracts';

/** The authenticated user attached to the request by AuthGuard. */
export interface ISessionUser {
	id: string;
	name: string;
	email: string;
	image: string | null;
	role: UserRole;
	createdAt: Date;
}
