import { Controller, Get, Param } from '@nestjs/common';
import { ApiCookieAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { ISessionUser } from '../../auth/SessionUser.interface';
import { CurrentUser } from '../../common/decorators/CurrentUser.decorator';
import { VsRecorderExportDto, VsRecorderTeamParamDto } from './vs-recorder.dto';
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
}
