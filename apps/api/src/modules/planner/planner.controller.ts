import {
	Body,
	Controller,
	Delete,
	Get,
	HttpCode,
	Param,
	Patch,
	Post,
	Put,
	Query,
} from '@nestjs/common';
import {
	ApiCookieAuth,
	ApiCreatedResponse,
	ApiNoContentResponse,
	ApiOkResponse,
	ApiTags,
} from '@nestjs/swagger';
import type { ISessionUser } from '../../auth/SessionUser.interface';
import { ApiConflict } from '../../common/decorators/ApiConflict.decorator';
import { CurrentUser } from '../../common/decorators/CurrentUser.decorator';
import {
	CreatePlannedOpponentDto,
	ImportPlannedOpponentsDto,
	PlannedOpponentDto,
	PlannedOpponentIdParamDto,
	PlannedOpponentPageDto,
	PlannedOpponentsImportDto,
	PlannedOpponentsQueryDto,
	ReorderPlannedOpponentsDto,
	SetPlannedArchetypesDto,
	UpdatePlannedOpponentDto,
	UploadPlannedPasteDto,
} from './planner.dto';
import { PokepasteUploadDto } from '../teams/teams.dto';
import { PlannerService } from './planner.service';

@ApiTags('planner')
@ApiCookieAuth()
@Controller('planned-opponents')
export class PlannerController {
	constructor(private readonly plannerService: PlannerService) {}

	/**
	 * A team's planned opponents in the planner's order, with their plans and the team's matches
	 * against each; only those with all of `species` in their six when given.
	 */
	@Get()
	@ApiOkResponse({ type: PlannedOpponentPageDto })
	list(@CurrentUser() user: ISessionUser, @Query() query: PlannedOpponentsQueryDto) {
		return this.plannerService.list(user.id, query);
	}

	/** Adds an opposing team to a team's planner, after the others (rule 8 for its plans). */
	@Post()
	@HttpCode(201)
	@ApiCreatedResponse({ type: PlannedOpponentDto })
	create(@CurrentUser() user: ISessionUser, @Body() body: CreatePlannedOpponentDto) {
		return this.plannerService.create(user.id, body);
	}

	/**
	 * Adds an opposing team for each pokepast.es link, after the others and in the order given;
	 * links that are not pastes, are in the planner already or cannot be read are left out, with why.
	 */
	@Post('imports')
	@HttpCode(201)
	@ApiCreatedResponse({ type: PlannedOpponentsImportDto })
	importPastes(@CurrentUser() user: ISessionUser, @Body() body: ImportPlannedOpponentsDto) {
		return this.plannerService.importPastes(user.id, body);
	}

	/**
	 * Uploads an opposing team to pokepast.es as the editor holds it (saved or not), titled by its
	 * name, and returns the link for the editor to keep. `502` when pokepast.es does not take it.
	 */
	@Post('pokepaste')
	@HttpCode(200)
	@ApiOkResponse({ type: PokepasteUploadDto })
	uploadPaste(@CurrentUser() user: ISessionUser, @Body() body: UploadPlannedPasteDto) {
		return this.plannerService.uploadPaste(user.id, body);
	}

	/** Puts a team's planned opponents in a new order, `204`. */
	@Post('reorder')
	@HttpCode(204)
	@ApiNoContentResponse()
	async reorder(@CurrentUser() user: ISessionUser, @Body() body: ReorderPlannedOpponentsDto) {
		await this.plannerService.reorder(user.id, body);
	}

	/** A planned opponent with its plans and the team's matches against it. */
	@Get(':id')
	@ApiOkResponse({ type: PlannedOpponentDto })
	get(@CurrentUser() user: ISessionUser, @Param() { id }: PlannedOpponentIdParamDto) {
		return this.plannerService.getOne(user.id, id);
	}

	/**
	 * Replaces a planned opponent's notes, six and plans from `version`; `409 STALE_VERSION` when it
	 * changed since (rule 4).
	 */
	@Patch(':id')
	@ApiConflict('STALE_VERSION')
	@ApiOkResponse({ type: PlannedOpponentDto })
	update(
		@CurrentUser() user: ISessionUser,
		@Param() { id }: PlannedOpponentIdParamDto,
		@Body() body: UpdatePlannedOpponentDto
	) {
		return this.plannerService.update(user.id, id, body);
	}

	/**
	 * Tags a planned opponent with archetypes by hand, replacing its tags; one taken off stays off,
	 * whatever its six fits. Not an edit of its version.
	 */
	@Put(':id/archetypes')
	@ApiOkResponse({ type: PlannedOpponentDto })
	setArchetypes(
		@CurrentUser() user: ISessionUser,
		@Param() { id }: PlannedOpponentIdParamDto,
		@Body() body: SetPlannedArchetypesDto
	) {
		return this.plannerService.setArchetypes(user.id, id, body);
	}

	/** Deletes a planned opponent with its plans, `204`. */
	@Delete(':id')
	@HttpCode(204)
	@ApiNoContentResponse()
	async delete(@CurrentUser() user: ISessionUser, @Param() { id }: PlannedOpponentIdParamDto) {
		await this.plannerService.delete(user.id, id);
	}
}
