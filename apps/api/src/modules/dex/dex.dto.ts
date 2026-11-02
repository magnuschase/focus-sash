import {
	DexSyncResultSchema,
	FormatSchema,
	SpeciesPageSchema,
	SpeciesQuerySchema,
} from '@focus-sash/contracts';
import { createZodDto } from 'nestjs-zod';

export class SpeciesQueryDto extends createZodDto(SpeciesQuerySchema) {}
export class SpeciesPageDto extends createZodDto(SpeciesPageSchema) {}
export class FormatDto extends createZodDto(FormatSchema) {}
export class DexSyncResultDto extends createZodDto(DexSyncResultSchema) {}
