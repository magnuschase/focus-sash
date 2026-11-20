import { Body, Controller, Delete, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import {
	ApiAcceptedResponse,
	ApiCookieAuth,
	ApiNoContentResponse,
	ApiOkResponse,
	ApiTags,
} from '@nestjs/swagger';
import type { ISessionUser } from '../../auth/SessionUser.interface';
import { ApiConflict } from '../../common/decorators/ApiConflict.decorator';
import { CurrentUser } from '../../common/decorators/CurrentUser.decorator';
import {
	ImportTournamentDto,
	LimitlessStandingPageDto,
	LimitlessStandingsQueryDto,
	LimitlessTournamentParamDto,
	LimitlessTournamentPageDto,
	LimitlessTournamentsQueryDto,
	PokedataTournamentPageDto,
	PokedataTournamentParamDto,
	PokedataTournamentsQueryDto,
	TournamentDto,
	TournamentIdParamDto,
	TournamentImportDto,
	TournamentPageDto,
	TournamentsQueryDto,
} from './tournaments.dto';
import { TournamentsService } from './tournaments.service';

@ApiTags('tournaments')
@ApiCookieAuth()
@Controller('tournaments')
export class TournamentsController {
	constructor(private readonly tournamentsService: TournamentsService) {}

	/** The user's imported tournaments, latest first, with how their run went. */
	@Get()
	@ApiOkResponse({ type: TournamentPageDto })
	list(@CurrentUser() user: ISessionUser, @Query() query: TournamentsQueryDto) {
		return this.tournamentsService.list(user.id, query);
	}

	/** Recent Limitless tournaments of a format; those the user imported say so. */
	@Get('limitless')
	@ApiOkResponse({ type: LimitlessTournamentPageDto })
	searchLimitless(@CurrentUser() user: ISessionUser, @Query() query: LimitlessTournamentsQueryDto) {
		return this.tournamentsService.searchLimitless(user.id, query);
	}

	/** Pokedata's official VGC tournaments, newest first; those the user imported say so. */
	@Get('pokedata')
	@ApiOkResponse({ type: PokedataTournamentPageDto })
	searchPokedata(@CurrentUser() user: ISessionUser, @Query() query: PokedataTournamentsQueryDto) {
		return this.tournamentsService.searchPokedata(user.id, query);
	}

	/** A Pokedata tournament's standings with every player's team sheet, best placing first. */
	@Get('pokedata/:externalId/standings')
	@ApiOkResponse({ type: LimitlessStandingPageDto })
	pokedataStandings(
		@Param() { externalId }: PokedataTournamentParamDto,
		@Query() query: LimitlessStandingsQueryDto
	) {
		return this.tournamentsService.pokedataStandings(externalId, query);
	}

	/**
	 * A Limitless tournament's standings with every player's team sheet, best placing first;
	 * `409 TOURNAMENT_NOT_FINISHED` while it runs, as Limitless shares it only once it is over.
	 */
	@Get('limitless/:externalId/standings')
	@ApiConflict('TOURNAMENT_NOT_FINISHED')
	@ApiOkResponse({ type: LimitlessStandingPageDto })
	limitlessStandings(
		@Param() { externalId }: LimitlessTournamentParamDto,
		@Query() query: LimitlessStandingsQueryDto
	) {
		return this.tournamentsService.limitlessStandings(externalId.toLowerCase(), query);
	}

	@Get(':id')
	@ApiOkResponse({ type: TournamentDto })
	get(@CurrentUser() user: ISessionUser, @Param() { id }: TournamentIdParamDto) {
		return this.tournamentsService.get(user.id, id);
	}

	/**
	 * Imports the user's rounds of a Limitless or Pokedata tournament into the team they played (or
	 * the one given), `202` with the queued import. A Limitless tournament can be imported only once
	 * it is over (`409 TOURNAMENT_NOT_FINISHED`); a Pokedata one also while it runs.
	 */
	@Post('import')
	@ApiConflict(
		'NO_LIMITLESS_ALIAS',
		'NO_RK9_ALIAS',
		'TEAM_ARCHIVED',
		'TOURNAMENT_FINISHED',
		'TOURNAMENT_NOT_FINISHED',
		'FOLLOW_LIMIT'
	)
	@HttpCode(202)
	@ApiAcceptedResponse({ type: TournamentImportDto })
	import(@CurrentUser() user: ISessionUser, @Body() body: ImportTournamentDto) {
		return this.tournamentsService.import(user.id, body);
	}

	/** Imports the tournament's new rounds now, `202`. */
	@Post(':id/sync')
	@HttpCode(202)
	@ApiAcceptedResponse({ type: TournamentImportDto })
	sync(@CurrentUser() user: ISessionUser, @Param() { id }: TournamentIdParamDto) {
		return this.tournamentsService.sync(user.id, id);
	}

	/** Follows a running tournament (at most 3 at once), `202` with the import of its rounds so far. */
	@Post(':id/follow')
	@ApiConflict('TOURNAMENT_FINISHED', 'FOLLOW_LIMIT')
	@HttpCode(202)
	@ApiAcceptedResponse({ type: TournamentImportDto })
	follow(@CurrentUser() user: ISessionUser, @Param() { id }: TournamentIdParamDto) {
		return this.tournamentsService.follow(user.id, id);
	}

	@Delete(':id/follow')
	@HttpCode(204)
	@ApiNoContentResponse()
	async unfollow(@CurrentUser() user: ISessionUser, @Param() { id }: TournamentIdParamDto) {
		await this.tournamentsService.unfollow(user.id, id);
	}
}
