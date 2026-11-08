import { applyDecorators, SetMetadata } from '@nestjs/common';
import { ApiForbiddenResponse } from '@nestjs/swagger';
import type { UserRole } from '@focus-sash/contracts';
import { ApiErrorDto } from '../openapi/ApiError.dto';

export const ROLES_KEY = 'roles';

/** Restricts a controller or handler to the given roles (checked by RolesGuard). */
export const Roles = (...roles: UserRole[]) =>
	applyDecorators(
		SetMetadata(ROLES_KEY, roles),
		ApiForbiddenResponse({
			type: ApiErrorDto,
			description: `Only for this role: ${roles.join(', ')}; \`FORBIDDEN\` otherwise`,
		})
	);
