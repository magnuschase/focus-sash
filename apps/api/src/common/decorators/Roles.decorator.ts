import { SetMetadata } from '@nestjs/common';
import type { UserRole } from '@focus-sash/contracts';

export const ROLES_KEY = 'roles';

/** Restricts a controller or handler to the given roles (checked by RolesGuard). */
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
