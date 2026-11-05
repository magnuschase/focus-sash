import {
	ImportVsRecorderSchema,
	VsRecorderExportSchema,
	VsRecorderImportSchema,
} from '@focus-sash/contracts';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export class VsRecorderExportDto extends createZodDto(VsRecorderExportSchema) {}
export class VsRecorderTeamParamDto extends createZodDto(z.object({ teamId: z.uuid() })) {}
export class ImportVsRecorderDto extends createZodDto(ImportVsRecorderSchema) {}
export class VsRecorderImportDto extends createZodDto(VsRecorderImportSchema) {}
