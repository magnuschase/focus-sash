import { Module } from '@nestjs/common';
import { AliasesModule } from '../aliases/aliases.module';
import { ArchetypesModule } from '../archetypes/archetypes.module';
import { ImportsModule } from '../imports/imports.module';
import { MatchesModule } from '../matches/matches.module';
import { PlannerModule } from '../planner/planner.module';
import { TeamsModule } from '../teams/teams.module';
import { TeamFilesController } from './team-files.controller';
import { TeamFilesRepository } from './team-files.repository';
import { TeamFilesService } from './team-files.service';
import { TEAM_FILES_REPOSITORY } from './team-files.tokens';

@Module({
	imports: [
		TeamsModule,
		AliasesModule,
		ArchetypesModule,
		MatchesModule,
		ImportsModule,
		PlannerModule,
	],
	controllers: [TeamFilesController],
	providers: [TeamFilesService, { provide: TEAM_FILES_REPOSITORY, useClass: TeamFilesRepository }],
})
export class TeamFilesModule {}
