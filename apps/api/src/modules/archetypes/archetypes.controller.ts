import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put, Query } from '@nestjs/common';
import {
	ApiCookieAuth,
	ApiCreatedResponse,
	ApiNoContentResponse,
	ApiOkResponse,
	ApiTags,
} from '@nestjs/swagger';
import type { ISessionUser } from '../../auth/SessionUser.interface';
import { CurrentUser } from '../../common/decorators/CurrentUser.decorator';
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

@ApiTags('archetypes')
@ApiCookieAuth()
@Controller('archetypes')
export class ArchetypesController {
	constructor(private readonly archetypesService: ArchetypesService) {}

	/** The presets and the user's own archetypes, presets first; of one format when given. */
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
	 * Adds an archetype (a preset with `preset: true`, admins only) and tags the matches whose
	 * opponent team fits it.
	 */
	@Post()
	@HttpCode(201)
	@ApiCreatedResponse({ type: ArchetypeDto })
	create(@CurrentUser() user: ISessionUser, @Body() body: SaveArchetypeDto) {
		return this.archetypesService.create(user, body);
	}

	/** Replaces an archetype (a preset: admins only) and tags the matches again. */
	@Put(':id')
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
	@HttpCode(204)
	@ApiNoContentResponse()
	async delete(@CurrentUser() user: ISessionUser, @Param() { id }: ArchetypeIdParamDto) {
		await this.archetypesService.delete(user, id);
	}
}
