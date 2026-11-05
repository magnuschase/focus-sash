import { Controller, Get, Param } from '@nestjs/common';
import { ApiCookieAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { ISessionUser } from '../../auth/SessionUser.interface';
import { CurrentUser } from '../../common/decorators/CurrentUser.decorator';
import { TeamFileDto, TeamFileParamDto } from './team-files.dto';
import { TeamFilesService } from './team-files.service';

@ApiTags('team-files')
@ApiCookieAuth()
@Controller('team-files')
export class TeamFilesController {
	constructor(private readonly teamFilesService: TeamFilesService) {}

	/** One of the user's teams as a file of the app's own format, with everything noted about it. */
	@Get(':teamId')
	@ApiOkResponse({ type: TeamFileDto })
	exportTeam(@CurrentUser() user: ISessionUser, @Param() { teamId }: TeamFileParamDto) {
		return this.teamFilesService.exportTeam(user.id, teamId);
	}
}
