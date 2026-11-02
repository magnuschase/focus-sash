import { Controller, HttpCode, Post } from '@nestjs/common';
import { ApiCookieAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { USER_ROLE } from '@focus-sash/contracts';
import { Roles } from '../../common/decorators/Roles.decorator';
import { DexSyncResultDto } from './dex.dto';
import { DexService } from './dex.service';

@ApiTags('admin')
@ApiCookieAuth()
@Roles(USER_ROLE.Admin)
@Controller('admin/dex')
export class DexAdminController {
	constructor(private readonly dexService: DexService) {}

	/** Pulls the latest species, forms and held items from Pokémon Showdown. */
	@Post('sync')
	@HttpCode(200)
	@ApiOkResponse({ type: DexSyncResultDto })
	sync() {
		return this.dexService.syncDex();
	}
}
