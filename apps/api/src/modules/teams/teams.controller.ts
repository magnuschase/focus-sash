import {
	Body,
	Controller,
	Delete,
	Get,
	HttpCode,
	Param,
	Patch,
	Post,
	Query,
	Res,
} from '@nestjs/common';
import {
	ApiCookieAuth,
	ApiCreatedResponse,
	ApiNoContentResponse,
	ApiOkResponse,
	ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import type { ISessionUser } from '../../auth/SessionUser.interface';
import { ApiConflict } from '../../common/decorators/ApiConflict.decorator';
import { CurrentUser } from '../../common/decorators/CurrentUser.decorator';
import {
	DeleteTeamQueryDto,
	ImportTeamDto,
	ParsedPasteDto,
	ParsePasteDto,
	TeamDto,
	TeamIdParamDto,
	TeamMemberParamDto,
	TeamPageDto,
	TeamsQueryDto,
	UpdateTeamDto,
	UpdateTeamMemberDto,
} from './teams.dto';
import { TeamsService } from './teams.service';

@ApiTags('teams')
@ApiCookieAuth()
@Controller('teams')
export class TeamsController {
	constructor(private readonly teamsService: TeamsService) {}

	@Get()
	@ApiOkResponse({ type: TeamPageDto })
	list(@CurrentUser() user: ISessionUser, @Query() query: TeamsQueryDto) {
		return this.teamsService.list(user.id, query);
	}

	@Get(':id')
	@ApiOkResponse({ type: TeamDto })
	get(@CurrentUser() user: ISessionUser, @Param() { id }: TeamIdParamDto) {
		return this.teamsService.get(user.id, id);
	}

	/**
	 * Reads a pokepast.es link or Showdown export text without saving a team, e.g. an opponent's open
	 * team sheet for match notes.
	 */
	@Post('parse')
	@HttpCode(200)
	@ApiOkResponse({ type: ParsedPasteDto })
	parse(@Body() body: ParsePasteDto) {
		return this.teamsService.parsePaste(body);
	}

	/** Imports a team from a pokepast.es link or pasted Showdown export text. */
	@Post()
	@ApiCreatedResponse({ type: TeamDto })
	async import(
		@CurrentUser() user: ISessionUser,
		@Body() body: ImportTeamDto,
		@Res({ passthrough: true }) response: Response
	) {
		const team = await this.teamsService.import(user.id, body);
		response.location(`/api/v1/teams/${team.id}`);
		return team;
	}

	@Patch(':id')
	@ApiOkResponse({ type: TeamDto })
	update(
		@CurrentUser() user: ISessionUser,
		@Param() { id }: TeamIdParamDto,
		@Body() body: UpdateTeamDto
	) {
		return this.teamsService.update(user.id, id, body);
	}

	/**
	 * Changes the stat alignment or Stat Points of one Pokémon of the team (`slot` 1–6, in paste
	 * order); the team's paste is rewritten with it.
	 */
	@Patch(':id/members/:slot')
	@ApiOkResponse({ type: TeamDto })
	updateMember(
		@CurrentUser() user: ISessionUser,
		@Param() { id, slot }: TeamMemberParamDto,
		@Body() body: UpdateTeamMemberDto
	) {
		return this.teamsService.updateMember(user.id, id, slot, body);
	}

	@Post(':id/activate')
	@ApiConflict('TEAM_ARCHIVED')
	@HttpCode(200)
	@ApiOkResponse({ type: TeamDto })
	activate(@CurrentUser() user: ISessionUser, @Param() { id }: TeamIdParamDto) {
		return this.teamsService.activate(user.id, id);
	}

	@Post(':id/archive')
	@HttpCode(200)
	@ApiOkResponse({ type: TeamDto })
	archive(@CurrentUser() user: ISessionUser, @Param() { id }: TeamIdParamDto) {
		return this.teamsService.archive(user.id, id);
	}

	@Post(':id/restore')
	@HttpCode(200)
	@ApiOkResponse({ type: TeamDto })
	restore(@CurrentUser() user: ISessionUser, @Param() { id }: TeamIdParamDto) {
		return this.teamsService.restore(user.id, id);
	}

	@Delete(':id')
	@ApiConflict('TEAM_HAS_MATCHES')
	@HttpCode(204)
	@ApiNoContentResponse()
	delete(
		@CurrentUser() user: ISessionUser,
		@Param() { id }: TeamIdParamDto,
		@Query() query: DeleteTeamQueryDto
	) {
		return this.teamsService.delete(user.id, id, query);
	}
}
