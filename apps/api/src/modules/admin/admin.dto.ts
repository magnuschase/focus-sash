import {
	AdminUserPageSchema,
	AdminUserSchema,
	AdminUsersQuerySchema,
	UpdateUserRoleSchema,
} from '@focus-sash/contracts';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export class AdminUsersQueryDto extends createZodDto(AdminUsersQuerySchema) {}
export class AdminUserDto extends createZodDto(AdminUserSchema) {}
export class AdminUserPageDto extends createZodDto(AdminUserPageSchema) {}
export class UpdateUserRoleDto extends createZodDto(UpdateUserRoleSchema) {}
export class UserIdParamDto extends createZodDto(z.object({ id: z.string().min(1).max(64) })) {}
