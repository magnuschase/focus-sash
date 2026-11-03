import { Module } from '@nestjs/common';
import { GamesController } from './games.controller';
import { MatchesController } from './matches.controller';
import { MatchesRepository } from './matches.repository';
import { MatchesService } from './matches.service';
import { MATCHES_REPOSITORY } from './matches.tokens';

@Module({
	controllers: [MatchesController, GamesController],
	providers: [MatchesService, { provide: MATCHES_REPOSITORY, useClass: MatchesRepository }],
})
export class MatchesModule {}
