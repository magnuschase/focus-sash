import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiCookieAuth, ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { ISessionUser } from '../../auth/SessionUser.interface';
import { ApiConflict } from '../../common/decorators/ApiConflict.decorator';
import { CurrentUser } from '../../common/decorators/CurrentUser.decorator';
import {
	ImportTeamFileDto,
	TeamFileDto,
	TeamFileImportDto,
	TeamFileParamDto,
} from './team-files.dto';
import { TeamFilesService } from './team-files.service';

@ApiTags('team-files')
@ApiCookieAuth()
@Controller('team-files')
export class TeamFilesController {
	constructor(private readonly teamFilesService: TeamFilesService) {}

	/** One of the user's teams as a file of the app's own format, with everything noted about it. */
	@Get(':teamId')
	@ApiConflict('TEAM_HAS_NO_PASTE')
	@ApiOkResponse({ type: TeamFileDto })
	exportTeam(@CurrentUser() user: ISessionUser, @Param() { teamId }: TeamFileParamDto) {
		return this.teamFilesService.exportTeam(user.id, teamId);
	}

	/**
	 * Imports a team file: a new team from its paste or into one of the user's teams of its format,
	 * with its matches, tournaments, archetypes, names and planned opponents.
	 */
	@Post()
	@ApiConflict('TEAM_ARCHIVED', 'FORMAT_MISMATCH')
	@ApiCreatedResponse({ type: TeamFileImportDto })
	importTeam(@CurrentUser() user: ISessionUser, @Body() body: ImportTeamFileDto) {
		return this.teamFilesService.importTeam(user, body);
	}
}
