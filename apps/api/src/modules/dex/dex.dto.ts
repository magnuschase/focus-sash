import {
	DexSyncResultSchema,
	FormatSchema,
	ItemPageSchema,
	ItemsQuerySchema,
	MovePageSchema,
	MovesQuerySchema,
	SpeciesPageSchema,
	SpeciesQuerySchema,
	SpeciesSchema,
} from '@focus-sash/contracts';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export class SpeciesQueryDto extends createZodDto(SpeciesQuerySchema) {}
export class SpeciesPageDto extends createZodDto(SpeciesPageSchema) {}
export class FormatDto extends createZodDto(FormatSchema) {}
export class DexSyncResultDto extends createZodDto(DexSyncResultSchema) {}
export class SpeciesDto extends createZodDto(SpeciesSchema) {}
export class SpeciesIdParamDto extends createZodDto(z.object({ id: z.string().min(1).max(60) })) {}
export class ItemsQueryDto extends createZodDto(ItemsQuerySchema) {}
export class ItemPageDto extends createZodDto(ItemPageSchema) {}
export class MovesQueryDto extends createZodDto(MovesQuerySchema) {}
export class MovePageDto extends createZodDto(MovePageSchema) {}
