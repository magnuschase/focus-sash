import { Body, Controller, Get, HttpCode, Param, Post, Query, Res, Sse } from '@nestjs/common';
import {
	ApiAcceptedResponse,
	ApiCookieAuth,
	ApiOkResponse,
	ApiProduces,
	ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import type { ISessionUser } from '../../auth/SessionUser.interface';
import { CurrentUser } from '../../common/decorators/CurrentUser.decorator';
import {
	ImportJobDto,
	ImportJobIdParamDto,
	ImportJobPageDto,
	ImportJobReplayPageDto,
	ImportJobReplaysQueryDto,
	ImportJobsQueryDto,
	ImportShowdownReplaysDto,
	ImportShowdownUserDto,
	RefileImportedMatchesResultDto,
} from './imports.dto';
import { ImportsService } from './imports.service';

@ApiTags('imports')
@ApiCookieAuth()
@Controller('imports')
export class ImportsController {
	constructor(private readonly importsService: ImportsService) {}

	/**
	 * Live progress of all the user's imports as server-sent events: `progress` (an import) on every
	 * change and `ping` keep-alives. Declared before `:id`, which would otherwise match "events".
	 */
	@Sse('events')
	@ApiProduces('text/event-stream')
	@ApiOkResponse({ description: 'text/event-stream of `progress` events carrying an ImportJob' })
	events(@CurrentUser() user: ISessionUser) {
		return this.importsService.watch(user.id);
	}

	/** The user's imports, newest first; `?status=QUEUED&status=RUNNING` is the import queue. */
	@Get()
	@ApiOkResponse({ type: ImportJobPageDto })
	list(@CurrentUser() user: ISessionUser, @Query() query: ImportJobsQueryDto) {
		return this.importsService.list(user.id, query);
	}

	@Get(':id')
	@ApiOkResponse({ type: ImportJobDto })
	get(@CurrentUser() user: ISessionUser, @Param() { id }: ImportJobIdParamDto) {
		return this.importsService.get(user.id, id);
	}

	/** The import's replays in order; `?status=FAILED` lists the ones that failed and why. */
	@Get(':id/replays')
	@ApiOkResponse({ type: ImportJobReplayPageDto })
	listReplays(
		@CurrentUser() user: ISessionUser,
		@Param() { id }: ImportJobIdParamDto,
		@Query() query: ImportJobReplaysQueryDto
	) {
		return this.importsService.listReplays(user.id, id, query);
	}

	/** Queues an import of Showdown replay links; the worker processes it in the background. */
	@Post('showdown/replays')
	@HttpCode(202)
	@ApiAcceptedResponse({ type: ImportJobDto })
	async importReplays(
		@CurrentUser() user: ISessionUser,
		@Body() body: ImportShowdownReplaysDto,
		@Res({ passthrough: true }) response: Response
	) {
		const job = await this.importsService.importReplays(user.id, body);
		response.location(`/api/v1/imports/${job.id}`);
		return job;
	}

	/** Queues an import of every public replay of a Showdown name in a format. */
	@Post('showdown/user')
	@HttpCode(202)
	@ApiAcceptedResponse({ type: ImportJobDto })
	async importUser(
		@CurrentUser() user: ISessionUser,
		@Body() body: ImportShowdownUserDto,
		@Res({ passthrough: true }) response: Response
	) {
		const job = await this.importsService.importUser(user.id, body);
		response.location(`/api/v1/imports/${job.id}`);
		return job;
	}

	/**
	 * Moves every imported Showdown match to the team whose six matches its team preview, e.g. after
	 * an import put a whole name's replays under one team.
	 */
	@Post('showdown/refile')
	@HttpCode(200)
	@ApiOkResponse({ type: RefileImportedMatchesResultDto })
	refile(@CurrentUser() user: ISessionUser) {
		return this.importsService.refileImportedMatches(user.id);
	}
}
