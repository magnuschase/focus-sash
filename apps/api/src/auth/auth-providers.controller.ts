import { Controller, Get, Inject } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { AuthProviders } from '@focus-sash/contracts';
import { Public } from '../common/decorators/Public.decorator';
import type { Auth } from './auth.factory';
import { AuthProvidersDto } from './auth-providers.dto';
import { AUTH } from './auth.tokens';

@ApiTags('auth')
@Controller('auth/providers')
export class AuthProvidersController {
	constructor(@Inject(AUTH) private readonly auth: Auth) {}

	/** What the sign-in page can offer besides e-mail and password. */
	@Public()
	@Get()
	@ApiOkResponse({ type: AuthProvidersDto })
	list(): AuthProviders {
		return { discord: 'discord' in (this.auth.options.socialProviders ?? {}) };
	}
}
