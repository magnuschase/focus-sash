import { Controller, Get, HttpCode, Post, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { ISessionUser } from '../../auth/SessionUser.interface';
import { CurrentUser } from '../../common/decorators/CurrentUser.decorator';
import { MatchPageDto, MatchesQueryDto, SortMatchesResultDto } from './matches.dto';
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

	/**
	 * Repairs how imported matches are filed: merges Bo3 sets spread over several matches and moves
	 * every match to the team whose six matches its team preview, e.g. after an import put a whole
	 * name's replays under one team.
	 */
	@Post('sort')
	@HttpCode(200)
	@ApiOkResponse({ type: SortMatchesResultDto })
	sort(@CurrentUser() user: ISessionUser) {
		return this.matchesService.sort(user.id);
	}
}
