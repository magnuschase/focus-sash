import { Controller, Get, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { ISessionUser } from '../../auth/SessionUser.interface';
import { CurrentUser } from '../../common/decorators/CurrentUser.decorator';
import {
	AnalyticsQueryDto,
	ArchetypeMatrixDto,
	ArchetypeMatrixQueryDto,
	TeamArchetypesDto,
	TeamMatchupsDto,
	TeamMovesDto,
	TeamOverviewDto,
	TeamUsageDto,
} from './analytics.dto';
import { AnalyticsService } from './analytics.service';

/** Statistics of one of the user's teams over its games from every source (`?source=` narrows it). */
@ApiTags('analytics')
@ApiCookieAuth()
@Controller('analytics')
export class AnalyticsController {
	constructor(private readonly analyticsService: AnalyticsService) {}

	/** The team's record over games and matches, and games per source. */
	@Get('overview')
	@ApiOkResponse({ type: TeamOverviewDto })
	overview(@CurrentUser() user: ISessionUser, @Query() query: AnalyticsQueryDto) {
		return this.analyticsService.overview(user.id, query);
	}

	/** How each of the six was brought, led and mega evolved, and the lead pairs. */
	@Get('usage')
	@ApiOkResponse({ type: TeamUsageDto })
	usage(@CurrentUser() user: ISessionUser, @Query() query: AnalyticsQueryDto) {
		return this.analyticsService.usage(user.id, query);
	}

	/** Win rate and attendance against every Pokémon the team's opponents had. */
	@Get('matchups')
	@ApiOkResponse({ type: TeamMatchupsDto })
	matchups(@CurrentUser() user: ISessionUser, @Query() query: AnalyticsQueryDto) {
		return this.analyticsService.matchups(user.id, query);
	}

	/** Moves the six used, from replay logs. */
	@Get('moves')
	@ApiOkResponse({ type: TeamMovesDto })
	moves(@CurrentUser() user: ISessionUser, @Query() query: AnalyticsQueryDto) {
		return this.analyticsService.moves(user.id, query);
	}

	/** The record, lead pairs and brings against each archetype the team's opponents were tagged with. */
	@Get('archetypes')
	@ApiOkResponse({ type: TeamArchetypesDto })
	archetypes(@CurrentUser() user: ISessionUser, @Query() query: AnalyticsQueryDto) {
		return this.analyticsService.archetypes(user.id, query);
	}

	/** Every team of the user's in a format against every archetype it met. */
	@Get('archetype-matrix')
	@ApiOkResponse({ type: ArchetypeMatrixDto })
	archetypeMatrix(@CurrentUser() user: ISessionUser, @Query() query: ArchetypeMatrixQueryDto) {
		return this.analyticsService.archetypeMatrix(user.id, query);
	}
}
