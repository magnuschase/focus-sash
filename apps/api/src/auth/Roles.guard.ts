import { Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { UserRole } from '@focus-sash/contracts';
import type { IAppRequest } from '../common/AppRequest.interface';
import { ROLES_KEY } from '../common/decorators/Roles.decorator';
import { ForbiddenError } from '../common/errors/ForbiddenError';

/** Runs after AuthGuard; rejects users whose role is not listed in `@Roles(...)` (HTTP requests only). */
@Injectable()
export class RolesGuard implements CanActivate {
	constructor(private readonly reflector: Reflector) {}

	canActivate(context: ExecutionContext) {
		if (context.getType() !== 'http') {
			return true;
		}
		const roles = this.reflector.getAllAndOverride<UserRole[] | undefined>(ROLES_KEY, [
			context.getHandler(),
			context.getClass(),
		]);
		if (!roles?.length) {
			return true;
		}

		const { user } = context.switchToHttp().getRequest<IAppRequest>();
		if (!user || !roles.includes(user.role)) {
			throw new ForbiddenError();
		}
		return true;
	}
}
