import {
	ImportTournamentSchema,
	LimitlessTournamentPageSchema,
	LimitlessTournamentsQuerySchema,
	TournamentImportSchema,
	TournamentPageSchema,
	TournamentSchema,
	TournamentsQuerySchema,
} from '@focus-sash/contracts';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export class TournamentsQueryDto extends createZodDto(TournamentsQuerySchema) {}
export class TournamentPageDto extends createZodDto(TournamentPageSchema) {}
export class TournamentDto extends createZodDto(TournamentSchema) {}
export class ImportTournamentDto extends createZodDto(ImportTournamentSchema) {}
export class TournamentImportDto extends createZodDto(TournamentImportSchema) {}
export class LimitlessTournamentsQueryDto extends createZodDto(LimitlessTournamentsQuerySchema) {}
export class LimitlessTournamentPageDto extends createZodDto(LimitlessTournamentPageSchema) {}
export class TournamentIdParamDto extends createZodDto(z.object({ id: z.uuid() })) {}
