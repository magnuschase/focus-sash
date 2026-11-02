import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { ISessionUser } from '../../auth/SessionUser.interface';
import type { IAppRequest } from '../AppRequest.interface';
import { UnauthorizedError } from '../errors/UnauthorizedError';

export const CurrentUser = createParamDecorator(
	(_data: unknown, context: ExecutionContext): ISessionUser => {
		const { user } = context.switchToHttp().getRequest<IAppRequest>();
		if (!user) {
			throw new UnauthorizedError();
		}
		return user;
	}
);
