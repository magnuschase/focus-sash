import { Module } from '@nestjs/common';
import { MatchesModule } from '../matches/matches.module';
import { TeamsModule } from '../teams/teams.module';
import { PlannerController } from './planner.controller';
import { PlannerRepository } from './planner.repository';
import { PlannerService } from './planner.service';
import { PLANNER_REPOSITORY } from './planner.tokens';

@Module({
	imports: [MatchesModule, TeamsModule],
	controllers: [PlannerController],
	providers: [PlannerService, { provide: PLANNER_REPOSITORY, useClass: PlannerRepository }],
	exports: [PlannerService],
})
export class PlannerModule {}
