import { z } from 'zod';
import { createPageSchema } from '../common/pagination.schema';
import { MeSchema } from '../me/me.schema';

export const AdminUserSchema = MeSchema.extend({
	banned: z.boolean(),
});

export const AdminUserPageSchema = createPageSchema(AdminUserSchema);

export type AdminUser = z.infer<typeof AdminUserSchema>;
export type AdminUserPage = z.infer<typeof AdminUserPageSchema>;
