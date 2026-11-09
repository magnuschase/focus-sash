import {
	ImportTournamentSchema,
	LimitlessStandingPageSchema,
	LimitlessStandingsQuerySchema,
	LimitlessTournamentPageSchema,
	LimitlessTournamentsQuerySchema,
	POKEDATA_TOURNAMENT_ID,
	PokedataTournamentPageSchema,
	PokedataTournamentsQuerySchema,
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
export class PokedataTournamentsQueryDto extends createZodDto(PokedataTournamentsQuerySchema) {}
export class PokedataTournamentPageDto extends createZodDto(PokedataTournamentPageSchema) {}
export class TournamentIdParamDto extends createZodDto(z.object({ id: z.uuid() })) {}
export class LimitlessStandingsQueryDto extends createZodDto(LimitlessStandingsQuerySchema) {}
export class LimitlessStandingPageDto extends createZodDto(LimitlessStandingPageSchema) {}
export class PokedataTournamentParamDto extends createZodDto(
	z.object({ externalId: z.string().regex(POKEDATA_TOURNAMENT_ID, 'A Pokedata tournament id') })
) {}
export class LimitlessTournamentParamDto extends createZodDto(
	z.object({ externalId: z.string().regex(/^[0-9a-f]{24}$/i, 'A Limitless tournament id') })
) {}
