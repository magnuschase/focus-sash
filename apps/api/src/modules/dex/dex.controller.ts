import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import {
	FormatDto,
	ItemPageDto,
	ItemsQueryDto,
	MovePageDto,
	MovesQueryDto,
	SpeciesDto,
	SpeciesIdParamDto,
	SpeciesPageDto,
	SpeciesQueryDto,
} from './dex.dto';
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

	/** One species with its abilities. */
	@Get('species/:id')
	@ApiOkResponse({ type: SpeciesDto })
	getSpecies(@Param() { id }: SpeciesIdParamDto) {
		return this.dexService.getSpecies(id);
	}

	/**
	 * Held items by name, names starting with `q` first; `megaStone=true` for mega stones only,
	 * `champions=true` for those Pokémon Champions has.
	 */
	@Get('items')
	@ApiOkResponse({ type: ItemPageDto })
	listItems(@Query() query: ItemsQueryDto) {
		return this.dexService.listItems(query);
	}

	/** Moves by name, names starting with `q` first. */
	@Get('moves')
	@ApiOkResponse({ type: MovePageDto })
	listMoves(@Query() query: MovesQueryDto) {
		return this.dexService.listMoves(query);
	}

	@Get('formats')
	@ApiOkResponse({ type: [FormatDto] })
	listFormats() {
		return this.dexService.listFormats();
	}
}
