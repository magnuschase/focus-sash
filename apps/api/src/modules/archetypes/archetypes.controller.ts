import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put, Query } from '@nestjs/common';
import {
	ApiCookieAuth,
	ApiCreatedResponse,
	ApiForbiddenResponse,
	ApiNoContentResponse,
	ApiOkResponse,
	ApiTags,
} from '@nestjs/swagger';
import type { ISessionUser } from '../../auth/SessionUser.interface';
import { ApiConflict } from '../../common/decorators/ApiConflict.decorator';
import { CurrentUser } from '../../common/decorators/CurrentUser.decorator';
import { ApiErrorDto } from '../../common/openapi/ApiError.dto';
import {
	ArchetypeDto,
	ArchetypeIdParamDto,
	ArchetypePageDto,
	ArchetypeSuggestionPageDto,
	ArchetypeSuggestionsQueryDto,
	ArchetypesQueryDto,
	SaveArchetypeDto,
} from './archetypes.dto';
import { ArchetypesService } from './archetypes.service';

const PRESETS_ARE_FOR_ADMINS = {
	type: ApiErrorDto,
	description: 'Presets are for admins: `PRESET_ADMIN_ONLY`',
};

@ApiTags('archetypes')
@ApiCookieAuth()
@Controller('archetypes')
export class ArchetypesController {
	constructor(private readonly archetypesService: ArchetypesService) {}

	/**
	 * The presets and the user's own archetypes, presets first; with `formatId` those that apply to it,
	 * restricted to it or to no format.
	 */
	@Get()
	@ApiOkResponse({ type: ArchetypePageDto })
	list(@CurrentUser() user: ISessionUser, @Query() query: ArchetypesQueryDto) {
		return this.archetypesService.list(user, query);
	}

	/**
	 * Archetypes worth adding in a format: pairs of Pokémon the user's opponents often brought
	 * together that no archetype tags yet, with their usual partners.
	 */
	@Get('suggestions')
	@ApiOkResponse({ type: ArchetypeSuggestionPageDto })
	suggest(@CurrentUser() user: ISessionUser, @Query() query: ArchetypeSuggestionsQueryDto) {
		return this.archetypesService.suggest(user, query);
	}

	/**
	 * Adds an archetype (a preset with `preset: true`, admins only), for every format or restricted to
	 * `formatIds`, and tags the matches whose opponent team fits it.
	 */
	@Post()
	@ApiForbiddenResponse(PRESETS_ARE_FOR_ADMINS)
	@ApiConflict('ARCHETYPE_NAME_TAKEN')
	@HttpCode(201)
	@ApiCreatedResponse({ type: ArchetypeDto })
	create(@CurrentUser() user: ISessionUser, @Body() body: SaveArchetypeDto) {
		return this.archetypesService.create(user, body);
	}

	/**
	 * Replaces an archetype (a preset: admins only) and tags the matches again. Matches and planned
	 * opponents of formats it no longer applies to lose its tag, one given by hand too.
	 */
	@Put(':id')
	@ApiForbiddenResponse(PRESETS_ARE_FOR_ADMINS)
	@ApiConflict('ARCHETYPE_NAME_TAKEN')
	@ApiOkResponse({ type: ArchetypeDto })
	update(
		@CurrentUser() user: ISessionUser,
		@Param() { id }: ArchetypeIdParamDto,
		@Body() body: SaveArchetypeDto
	) {
		return this.archetypesService.update(user, id, body);
	}

	/** Deletes an archetype with its tags (a preset: admins only). */
	@Delete(':id')
	@ApiForbiddenResponse(PRESETS_ARE_FOR_ADMINS)
	@HttpCode(204)
	@ApiNoContentResponse()
	async delete(@CurrentUser() user: ISessionUser, @Param() { id }: ArchetypeIdParamDto) {
		await this.archetypesService.delete(user, id);
	}
}
