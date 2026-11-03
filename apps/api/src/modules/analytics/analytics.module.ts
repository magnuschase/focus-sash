import { Module } from '@nestjs/common';
import { MatchesModule } from '../matches/matches.module';
import { AnalyticsController } from './analytics.controller';
import { AnalyticsRepository } from './analytics.repository';
import { AnalyticsService } from './analytics.service';
import { ANALYTICS_REPOSITORY } from './analytics.tokens';

@Module({
	imports: [MatchesModule],
	controllers: [AnalyticsController],
	providers: [AnalyticsService, { provide: ANALYTICS_REPOSITORY, useClass: AnalyticsRepository }],
})
export class AnalyticsModule {}
