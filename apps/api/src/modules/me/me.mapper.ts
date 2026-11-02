import type { Me } from '@focus-sash/contracts';
import type { ISessionUser } from '../../auth/SessionUser.interface';

export const toMeResponse = (user: ISessionUser): Me => ({
	id: user.id,
	name: user.name,
	email: user.email,
	image: user.image,
	role: user.role,
	createdAt: user.createdAt.toISOString(),
});
