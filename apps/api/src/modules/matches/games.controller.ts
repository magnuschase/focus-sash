import { Controller, Get, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { ISessionUser } from '../../auth/SessionUser.interface';
import { CurrentUser } from '../../common/decorators/CurrentUser.decorator';
import { GamesQueryDto, PlayedGamePageDto } from './matches.dto';
import { MatchesService } from './matches.service';

@ApiTags('matches')
@ApiCookieAuth()
@Controller('games')
export class GamesController {
	constructor(private readonly matchesService: MatchesService) {}

	/** A team's games from every source, newest first, filtered by source, result and opponent. */
	@Get()
	@ApiOkResponse({ type: PlayedGamePageDto })
	list(@CurrentUser() user: ISessionUser, @Query() query: GamesQueryDto) {
		return this.matchesService.listGames(user.id, query);
	}
}
