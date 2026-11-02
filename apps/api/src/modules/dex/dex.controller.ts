import { Controller, Get, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { FormatDto, SpeciesPageDto, SpeciesQueryDto } from './dex.dto';
import { DexService } from './dex.service';

@ApiTags('dex')
@ApiCookieAuth()
@Controller()
export class DexController {
	constructor(private readonly dexService: DexService) {}

	@Get('species')
	@ApiOkResponse({ type: SpeciesPageDto })
	listSpecies(@Query() query: SpeciesQueryDto) {
		return this.dexService.listSpecies(query);
	}

	@Get('formats')
	@ApiOkResponse({ type: [FormatDto] })
	listFormats() {
		return this.dexService.listFormats();
	}
}
