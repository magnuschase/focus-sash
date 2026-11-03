import {
	AnalyticsQuerySchema,
	TeamMatchupsSchema,
	TeamMovesSchema,
	TeamOverviewSchema,
	TeamUsageSchema,
} from '@focus-sash/contracts';
import { createZodDto } from 'nestjs-zod';

export class AnalyticsQueryDto extends createZodDto(AnalyticsQuerySchema) {}
export class TeamOverviewDto extends createZodDto(TeamOverviewSchema) {}
export class TeamUsageDto extends createZodDto(TeamUsageSchema) {}
export class TeamMatchupsDto extends createZodDto(TeamMatchupsSchema) {}
export class TeamMovesDto extends createZodDto(TeamMovesSchema) {}
