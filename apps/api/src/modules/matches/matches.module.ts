import { Module } from '@nestjs/common';
import { GamesController } from './games.controller';
import { MatchesController } from './matches.controller';
import { MatchesRepository } from './matches.repository';
import { MatchesService } from './matches.service';
import { MATCHES_REPOSITORY } from './matches.tokens';
import { TeamFitsService } from './team-fits.service';

@Module({
	controllers: [MatchesController, GamesController],
	providers: [
		MatchesService,
		TeamFitsService,
		{ provide: MATCHES_REPOSITORY, useClass: MatchesRepository },
	],
	exports: [TeamFitsService, MatchesService],
})
export class MatchesModule {}
