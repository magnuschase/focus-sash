import { Controller, Get, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { ISessionUser } from '../../auth/SessionUser.interface';
import { CurrentUser } from '../../common/decorators/CurrentUser.decorator';
import { MatchPageDto, MatchesQueryDto } from './matches.dto';
import { MatchesService } from './matches.service';

@ApiTags('matches')
@ApiCookieAuth()
@Controller('matches')
export class MatchesController {
	constructor(private readonly matchesService: MatchesService) {}

	/** A team's matches from every source, newest first, filtered by source, result and opponent. */
	@Get()
	@ApiOkResponse({ type: MatchPageDto })
	list(@CurrentUser() user: ISessionUser, @Query() query: MatchesQueryDto) {
		return this.matchesService.list(user.id, query);
	}
}
