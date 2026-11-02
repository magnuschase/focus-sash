import { z } from 'zod';
import { USER_ROLE } from '../auth/UserRole.enum';

export const UpdateUserRoleSchema = z
	.object({
		role: z.enum(Object.values(USER_ROLE)),
	})
	.strict();

export type UpdateUserRole = z.infer<typeof UpdateUserRoleSchema>;
