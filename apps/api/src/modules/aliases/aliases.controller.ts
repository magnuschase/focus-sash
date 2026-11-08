import { Body, Controller, Delete, Get, HttpCode, Param, Post } from '@nestjs/common';
import {
	ApiCookieAuth,
	ApiCreatedResponse,
	ApiNoContentResponse,
	ApiOkResponse,
	ApiTags,
} from '@nestjs/swagger';
import type { ISessionUser } from '../../auth/SessionUser.interface';
import { ApiConflict } from '../../common/decorators/ApiConflict.decorator';
import { CurrentUser } from '../../common/decorators/CurrentUser.decorator';
import { AliasIdParamDto, CreatePlayerAliasDto, PlayerAliasDto } from './aliases.dto';
import { AliasesService } from './aliases.service';

/** The signed-in user's names on Showdown, Limitless and RK9 (used to recognise them in imports). */
@ApiTags('me')
@ApiCookieAuth()
@Controller('me/aliases')
export class AliasesController {
	constructor(private readonly aliasesService: AliasesService) {}

	@Get()
	@ApiOkResponse({ type: [PlayerAliasDto] })
	list(@CurrentUser() user: ISessionUser) {
		return this.aliasesService.list(user.id);
	}

	@Post()
	@ApiConflict('ALIAS_LIMIT', 'ALIAS_EXISTS')
	@ApiCreatedResponse({ type: PlayerAliasDto })
	create(@CurrentUser() user: ISessionUser, @Body() body: CreatePlayerAliasDto) {
		return this.aliasesService.create(user.id, body);
	}

	@Delete(':id')
	@HttpCode(204)
	@ApiNoContentResponse()
	delete(@CurrentUser() user: ISessionUser, @Param() { id }: AliasIdParamDto) {
		return this.aliasesService.delete(user.id, id);
	}
}
