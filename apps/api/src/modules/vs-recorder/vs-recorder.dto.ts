import { VsRecorderExportSchema } from '@focus-sash/contracts';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export class VsRecorderExportDto extends createZodDto(VsRecorderExportSchema) {}
export class VsRecorderTeamParamDto extends createZodDto(z.object({ teamId: z.uuid() })) {}
