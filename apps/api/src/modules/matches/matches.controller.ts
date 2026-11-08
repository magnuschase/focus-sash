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
	CreateMatchDto,
	DeleteMatchesDto,
	DeleteMatchesResultDto,
	KeepMatchesDto,
	KeepMatchesResultDto,
	MatchDetailDto,
	MatchDto,
	MatchIdParamDto,
	MatchRevisionDto,
	MatchTagDto,
	MatchPageDto,
	MatchesQueryDto,
	MoveMatchesDto,
	MoveMatchesResultDto,
	ResolveSourceProposalDto,
	RestoreRevisionDto,
	RevisionParamDto,
	SetMatchTagsDto,
	SortMatchesResultDto,
	UpdateMatchDto,
} from './matches.dto';
import { MatchesService } from './matches.service';

@ApiTags('matches')
@ApiCookieAuth()
@Controller('matches')
export class MatchesController {
	constructor(private readonly matchesService: MatchesService) {}

	/**
	 * The matches of one team (of every team without `teamId`) from every source, newest first,
	 * filtered by source, result, opponent and how their six fits the team they are filed under.
	 */
	@Get()
	@ApiOkResponse({ type: MatchPageDto })
	list(@CurrentUser() user: ISessionUser, @Query() query: MatchesQueryDto) {
		return this.matchesService.list(user.id, query);
	}

	/** Notes a match by hand, e.g. from a Pokémon Champions tournament, with its games and picks. */
	@Post()
	@ApiConflict('TEAM_ARCHIVED', 'SET_ALREADY_DECIDED')
	@HttpCode(201)
	@ApiCreatedResponse({ type: MatchDto })
	create(@CurrentUser() user: ISessionUser, @Body() body: CreateMatchDto) {
		return this.matchesService.create(user.id, body);
	}

	/**
	 * Repairs how imported matches are filed: merges Bo3 sets spread over several matches and moves
	 * every match to the team whose six matches its team preview, e.g. after an import put a whole
	 * name's replays under one team.
	 */
	@Post('sort')
	@HttpCode(200)
	@ApiOkResponse({ type: SortMatchesResultDto })
	sort(@CurrentUser() user: ISessionUser) {
		return this.matchesService.sort(user.id);
	}

	/**
	 * Moves matches to another of the user's teams in the same format, e.g. a misfiled set; they
	 * count for that team whatever their six.
	 */
	@Post('move')
	@ApiConflict('TEAM_ARCHIVED', 'FORMAT_MISMATCH')
	@HttpCode(200)
	@ApiOkResponse({ type: MoveMatchesResultDto })
	move(@CurrentUser() user: ISessionUser, @Body() body: MoveMatchesDto) {
		return this.matchesService.move(user.id, body);
	}

	/** Keeps matches outside their team in it, e.g. games of an earlier version of the team. */
	@Post('keep')
	@HttpCode(200)
	@ApiOkResponse({ type: KeepMatchesResultDto })
	keep(@CurrentUser() user: ISessionUser, @Body() body: KeepMatchesDto) {
		return this.matchesService.keep(user.id, body);
	}

	/** Deletes matches with their games, e.g. the games of a wrong import. */
	@Post('delete')
	@HttpCode(200)
	@ApiOkResponse({ type: DeleteMatchesResultDto })
	deleteMany(@CurrentUser() user: ISessionUser, @Body() body: DeleteMatchesDto) {
		return this.matchesService.delete(user.id, body);
	}

	/** A match with all of its notes: the opponent's sets, every game's notes and picks. */
	@Get(':id')
	@ApiOkResponse({ type: MatchDetailDto })
	get(@CurrentUser() user: ISessionUser, @Param() { id }: MatchIdParamDto) {
		return this.matchesService.get(user.id, id);
	}

	/**
	 * Replaces a match's notes with an edit made from `version`; a newer version on the server gives
	 * `409 STALE_VERSION`. Every edit is stored as a revision.
	 */
	@Patch(':id')
	@ApiConflict('STALE_VERSION', 'SET_ALREADY_DECIDED')
	@ApiOkResponse({ type: MatchDetailDto })
	update(
		@CurrentUser() user: ISessionUser,
		@Param() { id }: MatchIdParamDto,
		@Body() body: UpdateMatchDto
	) {
		return this.matchesService.update(user.id, id, body);
	}

	/**
	 * Tags a match with archetypes by hand, replacing its tags; one taken off stays off, whatever
	 * automatic tagging finds.
	 */
	@Put(':id/archetypes')
	@ApiOkResponse({ type: [MatchTagDto] })
	setTags(
		@CurrentUser() user: ISessionUser,
		@Param() { id }: MatchIdParamDto,
		@Body() body: SetMatchTagsDto
	) {
		return this.matchesService.setTags(user.id, id, body);
	}

	/** A match's history, newest first, each version with what it changed. */
	@Get(':id/revisions')
	@ApiOkResponse({ type: [MatchRevisionDto] })
	revisions(@CurrentUser() user: ISessionUser, @Param() { id }: MatchIdParamDto) {
		return this.matchesService.revisions(user.id, id);
	}

	/**
	 * Takes what Limitless says now of a round the user changed (`take: true`, a SYNC revision) or
	 * keeps their version (business rule 3).
	 */
	@Post(':id/source-proposal')
	@ApiConflict('NO_SOURCE_PROPOSAL')
	@HttpCode(200)
	@ApiOkResponse({ type: MatchDetailDto })
	resolveSourceProposal(
		@CurrentUser() user: ISessionUser,
		@Param() { id }: MatchIdParamDto,
		@Body() body: ResolveSourceProposalDto
	) {
		return this.matchesService.resolveSourceProposal(user.id, id, body);
	}

	/**
	 * Brings back an older version of a match as a new revision, made from the current `version`
	 * (`409 STALE_VERSION` otherwise).
	 */
	@Post(':id/revisions/:revision/restore')
	@ApiConflict('STALE_VERSION', 'ALREADY_CURRENT', 'REPLAY_IN_ANOTHER_MATCH')
	@HttpCode(200)
	@ApiOkResponse({ type: MatchDetailDto })
	restore(
		@CurrentUser() user: ISessionUser,
		@Param() { id, revision }: RevisionParamDto,
		@Body() body: RestoreRevisionDto
	) {
		return this.matchesService.restore(user.id, id, revision, body);
	}

	@Delete(':id')
	@HttpCode(204)
	@ApiNoContentResponse()
	async deleteOne(@CurrentUser() user: ISessionUser, @Param() { id }: MatchIdParamDto) {
		await this.matchesService.deleteOne(user.id, id);
	}
}
