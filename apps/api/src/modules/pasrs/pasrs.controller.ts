import { Controller, Get, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { ISessionUser } from '../../auth/SessionUser.interface';
import { CurrentUser } from '../../common/decorators/CurrentUser.decorator';
import { PasrsReportDto, PasrsReportQueryDto } from './pasrs.dto';
import { PasrsService } from './pasrs.service';

@ApiTags('pasrs')
@ApiCookieAuth()
@Controller('pasrs')
export class PasrsController {
	constructor(private readonly pasrsService: PasrsService) {}

	/** The PASRS spreadsheet report over a team's imported Showdown games. */
	@Get('report')
	@ApiOkResponse({ type: PasrsReportDto })
	report(@CurrentUser() user: ISessionUser, @Query() query: PasrsReportQueryDto) {
		return this.pasrsService.report(user.id, query);
	}
}
