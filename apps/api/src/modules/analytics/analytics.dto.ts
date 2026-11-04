import {
	AnalyticsQuerySchema,
	ArchetypeMatrixQuerySchema,
	ArchetypeMatrixSchema,
	TeamArchetypesSchema,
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
export class TeamArchetypesDto extends createZodDto(TeamArchetypesSchema) {}
export class ArchetypeMatrixQueryDto extends createZodDto(ArchetypeMatrixQuerySchema) {}
export class ArchetypeMatrixDto extends createZodDto(ArchetypeMatrixSchema) {}
