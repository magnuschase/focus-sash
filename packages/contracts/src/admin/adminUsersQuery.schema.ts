import { z } from 'zod';
import { USER_ROLE } from '../auth/UserRole.enum';
import { PaginationQuerySchema } from '../common/pagination.schema';

export const AdminUsersQuerySchema = PaginationQuerySchema.extend({
	q: z.string().trim().min(1).max(100).optional(),
	role: z.enum(Object.values(USER_ROLE)).optional(),
});

export type AdminUsersQuery = z.infer<typeof AdminUsersQuerySchema>;
