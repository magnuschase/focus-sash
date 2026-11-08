import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiCookieAuth, ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { ISessionUser } from '../../auth/SessionUser.interface';
import { ApiConflict } from '../../common/decorators/ApiConflict.decorator';
import { CurrentUser } from '../../common/decorators/CurrentUser.decorator';
import {
	ImportVsRecorderDto,
	VsRecorderExportDto,
	VsRecorderImportDto,
	VsRecorderTeamParamDto,
} from './vs-recorder.dto';
import { VsRecorderService } from './vs-recorder.service';

@ApiTags('vs-recorder')
@ApiCookieAuth()
@Controller('vs-recorder')
export class VsRecorderController {
	constructor(private readonly vsRecorderService: VsRecorderService) {}

	/** One of the user's teams in VS Recorder's export format (JSON it imports). */
	@Get('exports/:teamId')
	@ApiOkResponse({ type: VsRecorderExportDto })
	exportTeam(@CurrentUser() user: ISessionUser, @Param() { teamId }: VsRecorderTeamParamDto) {
		return this.vsRecorderService.exportTeam(user.id, teamId);
	}

	/**
	 * Imports a VS Recorder team, from its share code or its export: a new team (or a chosen one),
	 * its Showdown names, opponent plans and a queued import of its replays with their notes.
	 */
	@Post('imports')
	@ApiConflict('TEAM_ARCHIVED')
	@ApiCreatedResponse({ type: VsRecorderImportDto })
	importTeam(@CurrentUser() user: ISessionUser, @Body() body: ImportVsRecorderDto) {
		return this.vsRecorderService.importTeam(user.id, body);
	}
}
