import { Body, Controller, Delete, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiNoContentResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { ISessionUser } from '../../auth/SessionUser.interface';
import { CurrentUser } from '../../common/decorators/CurrentUser.decorator';
import {
	GameIdParamDto,
	GameReviewDto,
	GamesQueryDto,
	PlayedGamePageDto,
	ReviewGameDto,
} from './matches.dto';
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

	/** Marks the game as gone through (e.g. its replay watched again), or takes the mark off. */
	@Post(':id/review')
	@HttpCode(200)
	@ApiOkResponse({ type: GameReviewDto })
	review(
		@CurrentUser() user: ISessionUser,
		@Param() { id }: GameIdParamDto,
		@Body() body: ReviewGameDto
	) {
		return this.matchesService.reviewGame(user.id, id, body);
	}

	/**
	 * Deletes one game of a match, e.g. one from a wrong import: the games left are numbered again
	 * and the match's result recomputed; deleting the last game deletes the match.
	 */
	@Delete(':id')
	@HttpCode(204)
	@ApiNoContentResponse()
	async deleteOne(@CurrentUser() user: ISessionUser, @Param() { id }: GameIdParamDto) {
		await this.matchesService.deleteGame(user.id, id);
	}
}
