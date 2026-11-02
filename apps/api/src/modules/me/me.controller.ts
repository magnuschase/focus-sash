import { Controller, Get } from '@nestjs/common';
import { ApiCookieAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { ISessionUser } from '../../auth/SessionUser.interface';
import { CurrentUser } from '../../common/decorators/CurrentUser.decorator';
import { MeDto } from './me.dto';
import { toMeResponse } from './me.mapper';

@ApiTags('me')
@ApiCookieAuth()
@Controller('me')
export class MeController {
	@Get()
	@ApiOkResponse({ type: MeDto })
	getMe(@CurrentUser() user: ISessionUser) {
		return toMeResponse(user);
	}
}
