import { Inject, Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { fromNodeHeaders } from 'better-auth/node';
import type { IAppRequest } from '../common/AppRequest.interface';
import { IS_PUBLIC_KEY } from '../common/decorators/Public.decorator';
import { UnauthorizedError } from '../common/errors/UnauthorizedError';
import type { Auth } from './auth.factory';
import { AUTH } from './auth.tokens';
import { toSessionUser } from './toSessionUser';

/**
 * Global guard: every route needs a valid Better Auth session unless it is marked `@Public()`.
 * RabbitMQ handlers pass through global guards too; only HTTP requests carry a session.
 */
@Injectable()
export class AuthGuard implements CanActivate {
	constructor(
		private readonly reflector: Reflector,
		@Inject(AUTH) private readonly auth: Auth
	) {}

	async canActivate(context: ExecutionContext) {
		if (context.getType() !== 'http') {
			return true;
		}
		const isPublic = this.reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC_KEY, [
			context.getHandler(),
			context.getClass(),
		]);
		if (isPublic) {
			return true;
		}

		const request = context.switchToHttp().getRequest<IAppRequest>();
		const session = await this.auth.api.getSession({ headers: fromNodeHeaders(request.headers) });
		if (!session) {
			throw new UnauthorizedError();
		}

		request.user = toSessionUser(session.user);
		return true;
	}
}
