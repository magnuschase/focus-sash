import { Module } from '@nestjs/common';
import { TeamFilesController } from './team-files.controller';
import { TeamFilesRepository } from './team-files.repository';
import { TeamFilesService } from './team-files.service';
import { TEAM_FILES_REPOSITORY } from './team-files.tokens';

@Module({
	controllers: [TeamFilesController],
	providers: [TeamFilesService, { provide: TEAM_FILES_REPOSITORY, useClass: TeamFilesRepository }],
})
export class TeamFilesModule {}
